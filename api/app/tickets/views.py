from aiohttp.web import FileResponse
from aiohttp.web_exceptions import (
    HTTPBadRequest,
    HTTPForbidden,
    HTTPNotFound,
)
from aiohttp_apispec import docs, request_schema, response_schema
from marshmallow import ValidationError

from app.tickets.models import TicketPriority, TicketStatus
from app.tickets.schemas import (
    TicketAssignSchema,
    TicketCreateSchema,
    TicketEditSchema,
    TicketFilterSchema,
    TicketOkResponseSchema,
    TicketPrioritySchema,
    TicketResponseSchema,
    TicketsResponseSchema,
    TicketStatusSchema,
)
from app.web.mixins import (
    AdminRequiredView,
    AuthRequiredView,
    ExecutorRequiredView,
)
from app.web.schemas import ErrorResponseSchema
from app.web.utils import (
    delete_file,
    json_response,
    save_file,
    save_image,
)

__all__ = [
    "TicketAssignView",
    "TicketAttachmentView",
    "TicketAttachmentsView",
    "TicketImageView",
    "TicketPriorityView",
    "TicketStatusView",
    "TicketTakeView",
    "TicketView",
    "TicketsView",
]


def handle_accessor_error(error):
    if isinstance(error, LookupError):
        raise HTTPNotFound(text=str(error))

    if isinstance(error, PermissionError):
        raise HTTPForbidden(text=str(error))

    if isinstance(error, ValueError):
        raise HTTPBadRequest(text=str(error))

    raise error


def dump_ticket(ticket):
    return TicketResponseSchema().dump(ticket)


class TicketsView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Get tickets")
    @response_schema(TicketsResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=401)
    async def get(self):
        try:
            tag_ids = self.request.query.get("tag_ids", "")

            params = TicketFilterSchema().load(
                {
                    "status": self.request.query.get("status"),
                    "category_id": self.request.query.get("category_id"),
                    "priority": self.request.query.get("priority"),
                    "tag_ids": [
                        int(value) for value in tag_ids.split(",") if value
                    ],
                    "executor_id": self.request.query.get("executor_id"),
                    "limit": self.request.query.get("limit", 20),
                    "offset": self.request.query.get("offset", 0),
                }
            )

            if isinstance(params["tag_ids"], str):
                params["tag_ids"] = [
                    int(value)
                    for value in params["tag_ids"].split(",")
                    if value
                ]

            tickets = await self.store.tickets.get_tickets(
                account=self.request["account"],
                **params,
            )
        except (ValueError, TypeError) as error:
            raise HTTPBadRequest(text=str(error)) from error

        return json_response(
            data=TicketResponseSchema(many=True).dump(tickets)
        )

    @docs(tags=["Tickets"], summary="Create ticket")
    @response_schema(TicketOkResponseSchema, code=201)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=401)
    async def post(self):
        image_path = None
        attachment_paths = []

        try:
            if self.request.content_type == "multipart/form-data":
                data = {}
                reader = await self.request.multipart()

                while part := await reader.next():
                    if part.name == "image":
                        image_path = await save_image(part)

                    elif part.name == "attachments":
                        file_path, size = await save_file(part)

                        attachment_paths.append(
                            {
                                "filename": part.filename,
                                "file_path": file_path,
                                "content_type": part.headers.get(
                                    "Content-Type"
                                ),
                                "size": size,
                            }
                        )

                    else:
                        data[part.name] = await part.text()

                if "tag_ids" in data:
                    data["tag_ids"] = [
                        int(value)
                        for value in data["tag_ids"].split(",")
                        if value
                    ]

                if "tags" in data:
                    data["tags"] = [
                        value.strip()
                        for value in data["tags"].split(",")
                        if value.strip()
                    ]

            else:
                data = await self.request.json()

            data = TicketCreateSchema().load(data)

            ticket = await self.store.tickets.create_ticket(
                author=self.request["account"],
                name=data["name"],
                text=data["text"],
                category_id=data["category_id"],
                priority=TicketPriority(data["priority"]),
                image_path=image_path,
                tag_ids=data["tag_ids"],
                tags=data["tags"],
            )

            for attachment in attachment_paths:
                await self.store.tickets.add_attachment(
                    ticket_id=ticket.id,
                    account=self.request["account"],
                    **attachment,
                )

            if attachment_paths:
                ticket = await self.store.tickets.get_ticket(
                    ticket_id=ticket.id,
                    account=self.request["account"],
                )

            await self.store.audit.create(
                request=self.request,
                action="ticket.created",
                description="Ticket created",
                entity_type="ticket",
                entity_id=ticket.id,
                details={
                    "name": ticket.name,
                    "category_id": ticket.category_id,
                    "priority": ticket.priority.value,
                    "attachments_count": len(attachment_paths),
                    "has_image": image_path is not None,
                },
            )

            return json_response(
                data=dump_ticket(ticket),
                http_status=201,
            )

        except (ValidationError, ValueError) as error:
            if image_path:
                delete_file(image_path)

            for attachment in attachment_paths:
                delete_file(attachment["file_path"])

            if isinstance(error, ValidationError):
                message = "; ".join(
                    f"{field}: {', '.join(messages)}"
                    for field, messages in error.messages.items()
                )
            else:
                message = str(error)

            raise HTTPBadRequest(text=message) from error

        except Exception:
            if image_path:
                delete_file(image_path)

            for attachment in attachment_paths:
                delete_file(attachment["file_path"])

            raise


class TicketView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Get ticket")
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def get(self):
        ticket_id = int(self.request.match_info["ticket_id"])

        try:
            ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
        except (LookupError, PermissionError) as error:
            handle_accessor_error(error)

        return json_response(data=dump_ticket(ticket))

    @docs(tags=["Tickets"], summary="Edit ticket")
    @request_schema(TicketEditSchema)
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def patch(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        data = self.request["data"]

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )

            old_values = {
                key: getattr(old_ticket, key)
                for key in data
                if hasattr(old_ticket, key)
            }

            ticket = await self.store.tickets.edit_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
                **data,
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.updated",
            description="Ticket updated",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "changed_fields": list(data.keys()),
                "old_values": old_values,
                "new_values": data,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketStatusView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Change ticket status")
    @request_schema(TicketStatusSchema)
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def patch(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        data = self.request["data"]

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
            old_status = old_ticket.status.value

            ticket = await self.store.tickets.change_status(
                ticket_id=ticket_id,
                account=self.request["account"],
                status=TicketStatus(data["status"]),
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.status_changed",
            description="Ticket status changed",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "old_status": old_status,
                "new_status": ticket.status.value,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketPriorityView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Change ticket priority")
    @request_schema(TicketPrioritySchema)
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def patch(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        data = self.request["data"]

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
            old_priority = old_ticket.priority.value

            ticket = await self.store.tickets.change_priority(
                ticket_id=ticket_id,
                account=self.request["account"],
                priority=TicketPriority(data["priority"]),
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.priority_changed",
            description="Ticket priority changed",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "old_priority": old_priority,
                "new_priority": ticket.priority.value,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketTakeView(ExecutorRequiredView):
    @docs(tags=["Tickets"], summary="Take ticket")
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def post(self):
        ticket_id = int(self.request.match_info["ticket_id"])

        try:
            ticket = await self.store.tickets.take_ticket(
                ticket_id=ticket_id,
                executor=self.request["account"],
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.taken",
            description="Executor took ticket",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "executor_id": self.request["account"].id,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketAssignView(AdminRequiredView):
    @docs(tags=["Tickets"], summary="Assign ticket executor")
    @request_schema(TicketAssignSchema)
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def post(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        data = self.request["data"]

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
            old_executor_id = old_ticket.executor_id

            ticket = await self.store.tickets.assign_executor(
                ticket_id=ticket_id,
                executor_id=data["executor_id"],
                admin=self.request["account"],
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.executor_assigned",
            description="Ticket executor assigned",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "old_executor_id": old_executor_id,
                "new_executor_id": ticket.executor_id,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketImageView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Update ticket image")
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def put(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        reader = await self.request.multipart()
        part = await reader.next()

        if part is None or part.name != "image":
            raise HTTPBadRequest(text="Image is required")

        image_path = await save_image(part)

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
            had_image = old_ticket.image_path is not None

            ticket = await self.store.tickets.update_image(
                ticket_id=ticket_id,
                account=self.request["account"],
                image_path=image_path,
            )
        except (LookupError, PermissionError, ValueError) as error:
            delete_file(image_path)
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.image_updated",
            description="Ticket image updated",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "had_previous_image": had_image,
            },
        )

        return json_response(data=dump_ticket(ticket))

    @docs(tags=["Tickets"], summary="Delete ticket image")
    @response_schema(TicketOkResponseSchema)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def delete(self):
        ticket_id = int(self.request.match_info["ticket_id"])

        try:
            old_ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
            had_image = old_ticket.image_path is not None

            ticket = await self.store.tickets.delete_image(
                ticket_id=ticket_id,
                account=self.request["account"],
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        await self.store.audit.create(
            request=self.request,
            action="ticket.image_deleted",
            description="Ticket image deleted",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "had_image": had_image,
            },
        )

        return json_response(data=dump_ticket(ticket))


class TicketAttachmentsView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Add ticket attachments")
    @response_schema(TicketOkResponseSchema, code=201)
    @response_schema(ErrorResponseSchema, code=400)
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def post(self):
        ticket_id = int(self.request.match_info["ticket_id"])
        reader = await self.request.multipart()
        attachments = []

        try:
            while part := await reader.next():
                if part.name != "attachments":
                    continue

                file_path, size = await save_file(part)

                attachments.append(
                    {
                        "filename": part.filename,
                        "file_path": file_path,
                        "content_type": part.headers.get("Content-Type"),
                        "size": size,
                    }
                )

            if not attachments:
                raise HTTPBadRequest(text="Attachments are required")

            for attachment in attachments:
                await self.store.tickets.add_attachment(
                    ticket_id=ticket_id,
                    account=self.request["account"],
                    **attachment,
                )

            ticket = await self.store.tickets.get_ticket(
                ticket_id=ticket_id,
                account=self.request["account"],
            )

        except (LookupError, PermissionError, ValueError) as error:
            for attachment in attachments:
                delete_file(attachment["file_path"])

            handle_accessor_error(error)

        except Exception:
            for attachment in attachments:
                delete_file(attachment["file_path"])

            raise

        await self.store.audit.create(
            request=self.request,
            action="ticket.attachments_added",
            description="Ticket attachments added",
            entity_type="ticket",
            entity_id=ticket.id,
            details={
                "attachments_count": len(attachments),
                "filenames": [
                    attachment["filename"]
                    for attachment in attachments
                ],
            },
        )

        return json_response(
            data=dump_ticket(ticket),
            http_status=201,
        )


class TicketAttachmentView(AuthRequiredView):
    @docs(tags=["Tickets"], summary="Download ticket attachment")
    async def get(self):
        attachment_id = int(self.request.match_info["attachment_id"])

        try:
            attachment = await self.store.tickets.get_attachment(
                attachment_id=attachment_id,
                account=self.request["account"],
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        return FileResponse(
            path=attachment.file_path,
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{attachment.filename}"'
                ),
                "Content-Type": attachment.content_type,
            },
        )

    @docs(tags=["Tickets"], summary="Delete ticket attachment")
    @response_schema(ErrorResponseSchema, code=403)
    @response_schema(ErrorResponseSchema, code=404)
    async def delete(self):
        attachment_id = int(self.request.match_info["attachment_id"])

        try:
            attachment = await self.store.tickets.get_attachment(
                attachment_id=attachment_id,
                account=self.request["account"],
            )

            ticket_id = attachment.ticket_id
            filename = attachment.filename

            file_path = await self.store.tickets.delete_attachment(
                attachment_id=attachment_id,
                account=self.request["account"],
            )
        except (LookupError, PermissionError, ValueError) as error:
            handle_accessor_error(error)

        delete_file(file_path)

        await self.store.audit.create(
            request=self.request,
            action="ticket.attachment_deleted",
            description="Ticket attachment deleted",
            entity_type="ticket",
            entity_id=ticket_id,
            details={
                "attachment_id": attachment_id,
                "filename": filename,
            },
        )

        return json_response(data=None)
