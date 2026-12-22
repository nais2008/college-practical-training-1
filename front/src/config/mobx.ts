import { configure } from 'mobx'

export const configureMobx = () => {
  configure({
    enforceActions: 'always',
    computedRequiresReaction: false,
    reactionRequiresObservable: false,
    observableRequiresReaction: false,
  })
}
