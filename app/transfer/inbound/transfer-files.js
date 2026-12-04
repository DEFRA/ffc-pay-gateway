const { getControlFiles, ensureConnected } = require('../../sftp')
const { transferFile } = require('./transfer-file')

const transferFiles = async (transfer) => {
  const controlFiles = await getControlFiles(transfer)
  for (const controlFile of controlFiles) {
    try {
      await ensureConnected(transfer.server)
      await transferFile(transfer, controlFile)
    } catch (err) {
      console.error(`Transfer failed for control file ${controlFile}:`, err)
    }
  }
}

module.exports = {
  transferFiles
}
