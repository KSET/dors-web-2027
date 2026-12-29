import type { FormErrorData } from '#shared/types/forms'

// XMLHttpRequest, because fetch cannot report upload progress.
export function uploadFile(kind: UploadKind, file: File, onProgress?: (percent: number) => void) {
  return new Promise<Attachment>((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `/api/uploads?kind=${kind}`)
    request.setRequestHeader('X-File-Name', encodeURIComponent(file.name))
    request.setRequestHeader('Content-Type', 'application/octet-stream')
    request.responseType = 'json'
    request.upload.onprogress = ({ loaded, total }) => onProgress?.(Math.floor(loaded / total * 100))
    request.onload = () => {
      if (request.status === 200) resolve(request.response as Attachment)
      else reject(formFailure((request.response as { data?: FormErrorData } | null)?.data ?? {}, request.status))
    }
    request.onerror = () => reject(formFailure({ message: 'The upload did not work. Check your connection and try again.' }))
    request.send(file)
  })
}
