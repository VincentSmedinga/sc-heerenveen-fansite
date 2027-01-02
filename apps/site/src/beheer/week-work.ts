import type { AuditAction } from '@fansite/db/schema'

import { weekStart } from '#src/news'

import { listAccountActionsSince } from './audit-log'

// The card "Deze week" of Voetbal › Gegevens (issue 3061): what the editors changed since
// Monday 00:00 Dutch time, by the log of the admin, counted by kind and without names.

/** The kinds of change, in the order of the card. */
const kinds = [
  'Koppen verborgen',
  'Koppen goedgekeurd',
  'Koppen weer getoond',
  'Goedkeuringen van koppen ingetrokken',
  'Wedstrijden aangepast',
  'Personen aangepast',
  'Spelers toegevoegd of verwijderd',
  'Spelers aangepast',
  'Staf aangepast',
  'Selecties aangepast',
  'Clubs aangepast',
  'Stadions aangepast',
  'Scheidsrechters aangepast',
  'Ontbrekende gegevens gemarkeerd',
  'Artikelen aangepast',
  'Fankwisvragen aangepast',
  'Stukjes van fans beoordeeld',
  'Fanaccounts aangepast',
  'Accounts aangepast',
  'Forumdraadjes gekoppeld',
  'Thema aangepast',
] as const

type Kind = (typeof kinds)[number]

/** The kind of each action. A new action must get one, or the type check fails. */
export const kindOfAction: Record<AuditAction, Kind> = {
  'account.create': 'Accounts aangepast',
  'account.disable': 'Accounts aangepast',
  'account.edit': 'Accounts aangepast',
  'account.enable': 'Accounts aangepast',
  'article.create': 'Artikelen aangepast',
  'article.publish': 'Artikelen aangepast',
  'article.unpublish': 'Artikelen aangepast',
  'article.update': 'Artikelen aangepast',
  'club-name.reset': 'Clubs aangepast',
  'club-name.save': 'Clubs aangepast',
  'club.edit': 'Clubs aangepast',
  'club.merge': 'Clubs aangepast',
  'forum-thread.set': 'Forumdraadjes gekoppeld',
  'gap.mark': 'Ontbrekende gegevens gemarkeerd',
  'gap.renew': 'Ontbrekende gegevens gemarkeerd',
  'gap.unmark': 'Ontbrekende gegevens gemarkeerd',
  'ground-name.save': 'Stadions aangepast',
  'ground.create': 'Stadions aangepast',
  'ground.edit': 'Stadions aangepast',
  'home-ground.save': 'Stadions aangepast',
  'item.approve': 'Koppen goedgekeurd',
  'item.hide': 'Koppen verborgen',
  'item.show': 'Koppen weer getoond',
  'item.unapprove': 'Goedkeuringen van koppen ingetrokken',
  'match.add': 'Wedstrijden aangepast',
  'match.caught-up': 'Wedstrijden aangepast',
  'match.delete': 'Wedstrijden aangepast',
  'match.differs': 'Wedstrijden aangepast',
  'match.edit': 'Wedstrijden aangepast',
  'match.keep': 'Wedstrijden aangepast',
  'match.take-over': 'Wedstrijden aangepast',
  'match.undo': 'Wedstrijden aangepast',
  'person.edit': 'Personen aangepast',
  'person.merge': 'Personen aangepast',
  'player.add': 'Spelers toegevoegd of verwijderd',
  'player.edit': 'Spelers aangepast',
  'player.field-keep': 'Spelers aangepast',
  'player.field-take-over': 'Spelers aangepast',
  'player.remove': 'Spelers toegevoegd of verwijderd',
  'player.stats-differ': 'Spelers aangepast',
  'player.stats-keep': 'Spelers aangepast',
  'player.stats-take-over': 'Spelers aangepast',
  'quiz.create': 'Fankwisvragen aangepast',
  'quiz.edit': 'Fankwisvragen aangepast',
  'quiz.publish': 'Fankwisvragen aangepast',
  'quote.add': 'Wedstrijden aangepast',
  'quote.remove': 'Wedstrijden aangepast',
  'referee.edit': 'Scheidsrechters aangepast',
  'referee.merge': 'Scheidsrechters aangepast',
  'report.hide': 'Wedstrijden aangepast',
  'report.show': 'Wedstrijden aangepast',
  'squad.mark-complete': 'Selecties aangepast',
  'squad.unmark-complete': 'Selecties aangepast',
  'stadium.reset': 'Stadions aangepast',
  'stadium.save': 'Stadions aangepast',
  'staff.add': 'Staf aangepast',
  'staff.edit': 'Staf aangepast',
  'staff.remove': 'Staf aangepast',
  'story.approve': 'Stukjes van fans beoordeeld',
  'story.reject': 'Stukjes van fans beoordeeld',
  'story.remove': 'Stukjes van fans beoordeeld',
  'supporter.block': 'Fanaccounts aangepast',
  'supporter.forget-address': 'Fanaccounts aangepast',
  'supporter.rename': 'Fanaccounts aangepast',
  'supporter.unblock': 'Fanaccounts aangepast',
  'theme.black-off': 'Thema aangepast',
  'theme.black-on': 'Thema aangepast',
}

/**
 * The families of actions whose `itemId` is the number of the same thing: a save of a match,
 * its quotes and its reports are of one match. Every other family has numbers of its own, also
 * `home-ground`, which holds a club and not a ground.
 */
const sameThing: Record<string, string> = {
  'club-name': 'club',
  'ground-name': 'ground',
  quote: 'match',
  report: 'match',
}

/**
 * How many things of each kind the editors changed this week, and only the kinds with any. It
 * counts the items and not the lines of the log: two saves of one match are one match.
 */
export async function readWeekWork(db: Parameters<typeof listAccountActionsSince>[0], now = new Date()) {
  const rows = await listAccountActionsSince(db, weekStart(now))
  const items = new Map<Kind, Set<string>>()

  for (const { action, itemId } of rows) {
    const kind = kindOfAction[action]
    const family = action.slice(0, action.indexOf('.'))
    const key = `${sameThing[family] ?? family}:${itemId}`

    items.set(kind, (items.get(kind) ?? new Set()).add(key))
  }

  return kinds.flatMap((kind) => {
    const total = items.get(kind)?.size ?? 0

    return total === 0 ? [] : [{ kind, total }]
  })
}
