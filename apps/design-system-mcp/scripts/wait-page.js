// Something in front of the web server of mijn.host sometimes sends a runner a page that is
// titled "One moment, please..." instead of the site, with status 200. The page reloads itself
// after a few seconds, and a script doesn't get past it. The checks of the deploys recognise
// it: a runner that gets it asks from the host instead (from-host.js). The daily Lighthouse
// check recognises it too, and measures nothing then (scripts/lighthouse.js). None of them
// does anything to get past it.

/** What a check says when it got this page. */
export const waitPageReason = 'the host sent its wait page against bots, "One moment, please..."'

const title = /<title\b[^>]*>\s*One moment, please\.\.\.\s*<\/title>/i

/** Says whether an answer with this content type and body is the wait page of the host. */
export function isWaitPage(contentType, body) {
  return /^text\/html\b/i.test(contentType ?? '') && title.test(body)
}

/** Says whether an answer is the wait page. An answer whose body didn't arrive is not. */
export function isWaitPageAnswer(answer) {
  return answer?.body !== undefined && isWaitPage(answer.contentType, answer.body)
}
