import { recordPreviewShortcuts } from '#src/app/beheer/wedstrijden/[id]/gegevens/voorbeeld/page'
import { AdminBar } from '#src/beheer/AdminBar'

// Render on each request: who is logged in and what the record holds are not known at build.
export const dynamic = 'force-dynamic'

/** The bar of the admin and, under it, "Op deze pagina:" with the cards of the preview. */
export default async function PreviewShortcuts({ params }: { params: Promise<{ id: string }> }) {
  return (
    <>
      <AdminBar />
      {await recordPreviewShortcuts((await params).id)}
    </>
  )
}
