import { prisma } from '@/lib/prisma'
import Link from 'next/link'

// Reuse the same conservative sanitizer used in the public detail page
function sanitizeHtml(input: string) {
  if (!input) return ''
  let out = input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
  out = out.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
  out = out.replace(/\son[a-zA-Z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
  out = out.replace(/href\s*=\s*("|')\s*javascript:[^"']*("|')/gi, 'href="#"')
  out = out.replace(/style\s*=\s*("|')([^"']*position\s*:\s*(?:fixed|absolute)[^"']*)("|')/gi, '')
  out = out.replace(/style\s*=\s*("|')([^"']*z-index\s*:\s*\d+[^"']*)("|')/gi, '')
  return out
}

export default async function AdminStudyMaterialPage({ params }: { params: { id: string } }) {
  const id = params.id
  const item = await prisma.studyMaterial.findUnique({ where: { id }, include: { creator: true, grade: true, course: true, class: true } })
  if (!item) return (<div className="container mx-auto p-6"><h1 className="text-2xl font-bold">Not found</h1></div>)

  const fileUrl = item.fileUrl ?? null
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

        <div className="prose prose-lg study-material-article" style={{ maxWidth: 'none' }}>
          {contentHtml ? (
            <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
          ) : fileUrl ? (
            <div>
              <p>This material has an attached file.</p>
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl} alt={item.title || 'Study material image'} />
              ) : isPdf ? (
                <div className="mt-4 border rounded">
                  <object data={fileUrl} type="application/pdf" width="100%" height={600} aria-label="PDF preview">
                    <p>PDF preview is not available. <a href={fileUrl} target="_blank" rel="noreferrer">Open file</a></p>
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
          <Link href="/admin/study-materials" className="text-sm underline">Back to list</Link>
        </footer>
      </article>
    </div>
  )
}
