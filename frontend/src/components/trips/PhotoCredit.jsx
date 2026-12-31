import { getPhotoPage } from '../../api/photos'

// Names the source of a cover, which its licence asks for
const PhotoCredit = ({ cover }) => {
  const page = getPhotoPage(cover)

  if (!page) return null

  return (
    <a
      href={page}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-1.5 block w-fit text-xs text-slate-500 hover:text-indigo-600 hover:underline"
    >
      Photo: Wikimedia Commons, author and licence
    </a>
  )
}

export default PhotoCredit
