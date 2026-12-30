import type { PhotoInfo } from '../data/photos'

export function Photo({ photo: p, sizes, className = '' }: { photo: PhotoInfo; sizes: string; className?: string }) {
  return (
    <figure className={className}>
      <img
        src={`/photos/${p.file}-700.webp`}
        srcSet={`/photos/${p.file}-700.webp ${Math.min(700, Math.round((700 * p.width) / Math.max(p.width, p.height)))}w, /photos/${p.file}-1400.webp ${p.width}w`}
        sizes={sizes}
        width={p.width}
        height={p.height}
        alt={p.alt}
        loading="lazy"
        className="h-auto w-full rounded-2xl"
      />
      <figcaption className="mt-2 text-sm text-muted">
        {p.caption}{' '}
        <a className="link" href={p.source} target="_blank" rel="noreferrer">Photo: {p.author}</a>,{' '}
        <a className="link" href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a>
      </figcaption>
    </figure>
  )
}
