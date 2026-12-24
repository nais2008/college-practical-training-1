from aiohttp.web import run_app

from app.web.app import setup_app

if __name__ == "__main__":
    app = setup_app()

    host = app.config.app_host
    port = app.config.app_port

    run_app(app, host=host, port=port)
