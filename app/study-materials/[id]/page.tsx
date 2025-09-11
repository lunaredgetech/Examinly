import { prisma } from '@/lib/prisma'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import Link from 'next/link'

// Minimal server-side sanitizer to remove obviously dangerous content.
// This is intentionally conservative: remove <script> and <style> tags and any inline event handlers.
function sanitizeHtml(input: string) {
  if (!input) return ''
  // Remove script and style tags
  let out = input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
  out = out.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
  // Remove inline event handlers like onload, onclick
  out = out.replace(/\son[a-zA-Z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  // Remove javascript: URIs
  out = out.replace(/href\s*=\s*("|')\s*javascript:[^"']*("|')/gi, 'href="#"')
  // Drop style attributes that attempt to fix position or z-index which can create overlays
  out = out.replace(/style\s*=\s*("|')([^"']*position\s*:\s*(?:fixed|absolute)[^"']*)("|')/gi, '')
  out = out.replace(/style\s*=\s*("|')([^"']*z-index\s*:\s*\d+[^"']*)("|')/gi, '')
  return out
}

export default async function StudyMaterialPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  const id = params.id

  // Only authenticated users can view
  if (!session?.user) {
    return (
      <div className="container mx-auto p-6">
        <h1 className="text-2xl font-bold">Unauthorized</h1>
        <p>Please sign in to view this study material.</p>
      </div>
    )
  }

  const item = await prisma.studyMaterial.findUnique({ where: { id }, include: { creator: true, grade: true, course: true, class: true } })
  if (!item) return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)

  const fileUrl = item.fileUrl ?? null

  // Simple helpers
  const isPdf = fileUrl && fileUrl.toLowerCase().endsWith('.pdf')
  const isImage = fileUrl && (fileUrl.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i))

  const contentHtml = item.content ? sanitizeHtml(item.content) : ''

  return (
    <div className="container mx-auto px-4 py-8">
      <article className="mx-auto max-w-3xl">
        <header className="mb-6">
          <h1 className="text-3xl font-bold leading-tight">{item.title}</h1>
          <div className="mt-2 text-sm text-muted-foreground">
            By {item.creator?.name || item.creator?.email} — {new Date(item.createdAt).toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {item.course?.name ? `${item.course.name} • ` : ''}{item.grade?.name ? `Grade: ${item.grade.name}` : ''}{item.class?.name ? ` • Class: ${item.class.name}` : ''}
          </div>
        </header>

        {/* Safety-focused styles to prevent injected overlays from hiding content. These rules intentionally override common inline positioning. */}
        <style>{`
          .study-material-article *[style*="position"]{ position: static !important }
          .study-material-article *[style*="z-index"]{ z-index: auto !important }
          .study-material-article iframe, .study-material-article object, .study-material-article embed { max-width: 100%; }
          .study-material-article img { max-width: 100%; height: auto; }
        `}</style>

        <div className="prose prose-lg study-material-article" style={{ maxWidth: 'none' }}>
          {contentHtml ? (
            <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
          ) : fileUrl ? (
            <div>
              <p>This material has an attached file.</p>
              {isImage ? (
                // inline image preview
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl} alt={item.title || 'Study material image'} />
              ) : isPdf ? (
                // embed pdf in an accessible container
                <div className="mt-4 border rounded">
                  <object data={fileUrl} type="application/pdf" width="100%" height={600} aria-label="PDF preview">
                    <p>PDF preview is not available in your browser. <a href={fileUrl} target="_blank" rel="noreferrer">Open file</a></p>
                  </object>
                </div>
              ) : (
                <p className="mt-2"><a href={fileUrl} target="_blank" rel="noreferrer" className="underline">Open attached file</a></p>
              )}
            </div>
          ) : (
            <div>
              <p>{item.description}</p>
            </div>
          )}
        </div>

        <footer className="mt-8">
          <Link href="/" className="text-sm underline">Back</Link>
        </footer>
      </article>
    </div>
  )
}
