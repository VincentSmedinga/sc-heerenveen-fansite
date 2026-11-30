import { articleLimits } from '@fansite/db/schema'
import { formatNumber } from '@fansite/design-system/number'

import { bodyMaxLength } from '#src/beheer/article-form'

/**
 * How long each field may be, as the hints of the form say it. The text has its limit as a
 * number written the Dutch way, such as `20.000`.
 */
export const formLimits = {
  author: articleLimits.author,
  body: formatNumber(bodyMaxLength),
  intro: articleLimits.intro,
  title: articleLimits.title,
}
