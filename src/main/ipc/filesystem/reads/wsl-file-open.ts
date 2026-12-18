import { normalize } from 'node:path'
import { toWindowsWslUncPath } from '../../../../shared/file-access/wsl-paths'
import { isWindowsReservedDeviceName } from '../../../filesystem/windows-entry-name'
import type { RuntimeStore } from '../../../runtime/construction/runtime-store-contract'
import { parseWslPath, resolveWslGuestRealDirAsync } from '../../../wsl/filesystem/unc-path-access'
import { guardWslUncPathAccess } from '../../../wsl/filesystem/wsl-unc-access-gate'
import { resolveUserNamedRegularFile } from '../access/local-file-access-resolution'

export async function resolveWslFileForOpen(
  filePath: unknown,
  store: RuntimeStore
): Promise<string | null> {
  if (typeof filePath !== 'string' || filePath.includes('\0')) {
    return null
  }
  const source = normalize(filePath)
  const info = parseWslPath(source)
  if (!info || isWindowsReservedDeviceName(source)) {
    return null
  }
  return guardWslUncPathAccess(
    source,
    async () => {
      const realPath = await resolveWslGuestRealDirAsync(info.distro, info.linuxPath)
      return realPath !== null && realPath !== info.linuxPath
        ? resolveUserNamedRegularFile(toWindowsWslUncPath(realPath, info.distro), store)
        : null
    },
    { wake: true }
  )
}
