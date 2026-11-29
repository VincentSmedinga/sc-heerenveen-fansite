// Something in front of the web server of mijn.host sometimes sends a runner a page that is
// titled "One moment, please..." instead of the site, with status 200. The page reloads itself
// after a few seconds, and a script doesn't get past it. The checks of ds.heerenveen.org
// recognise it only to say what they got: they fail on it as on any other wrong answer, and do
// nothing to get past it.

/** What a check says when it got this page. */
export const waitPageReason = 'the host sent its wait page against bots, "One moment, please..."'

const title = /<title\b[^>]*>\s*One moment, please\.\.\.\s*<\/title>/i

/** Says whether an answer with this content type and body is the wait page of the host. */
export function isWaitPage(contentType, body) {
  return /^text\/html\b/i.test(contentType ?? '') && title.test(body)
}
