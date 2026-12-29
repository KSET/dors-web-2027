// The number of uploads in progress. Forms must wait for them before saving.
export const useUploading = () => useState('uploading', () => 0)

export function requireUploadsDone(uploading: Ref<number>) {
  if (uploading.value) throw formFailure({ message: 'Wait until your files are uploaded.' })
}
