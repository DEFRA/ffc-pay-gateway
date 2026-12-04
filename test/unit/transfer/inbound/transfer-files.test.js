jest.mock('../../../../app/sftp')
const { getControlFiles, ensureConnected, disconnect } = require('../../../../app/sftp')

jest.mock('../../../../app/transfer/inbound/transfer-file')
const { transferFile } = require('../../../../app/transfer/inbound/transfer-file')

const { transferFiles } = require('../../../../app/transfer/inbound/transfer-files')

const transfer = { server: 'Managed Gateway', directory: 'dir' }

describe('transfer files', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ensureConnected.mockResolvedValue()
    jest.spyOn(console, 'error').mockImplementation(() => { })
  })

  afterEach(() => {
    console.error.mockRestore()
  })

  test('should get control files', async () => {
    getControlFiles.mockReturnValueOnce([])
    await transferFiles(transfer)
    expect(getControlFiles).toHaveBeenCalledTimes(1)
  })

  test('should get control files for transfer', async () => {
    getControlFiles.mockReturnValueOnce([])
    await transferFiles(transfer)
    expect(getControlFiles).toHaveBeenCalledWith(transfer)
  })

  test('should not transfer files if no control files', async () => {
    getControlFiles.mockReturnValueOnce([])
    await transferFiles(transfer)
    expect(transferFile).toHaveBeenCalledTimes(0)
  })

  test('should not ensure connection if no control files', async () => {
    getControlFiles.mockReturnValueOnce([])
    await transferFiles(transfer)
    expect(ensureConnected).not.toHaveBeenCalled()
  })

  test('should transfer file for each control file', async () => {
    getControlFiles.mockReturnValueOnce([{ filename: 'filename1' }, { filename: 'filename2' }])
    await transferFiles(transfer)
    expect(transferFile).toHaveBeenCalledTimes(2)
  })

  test('should transfer each control file with transfer', async () => {
    getControlFiles.mockReturnValueOnce(['file1', 'file2'])
    await transferFiles(transfer)
    expect(transferFile).toHaveBeenNthCalledWith(1, transfer, 'file1')
    expect(transferFile).toHaveBeenNthCalledWith(2, transfer, 'file2')
  })

  test('should transfer file for each control file if first file throws error', async () => {
    getControlFiles.mockReturnValueOnce([{ filename: 'filename1' }, { filename: 'filename2' }])
    transferFile.mockImplementationOnce(() => { throw new Error() })
    await transferFiles(transfer)
    expect(transferFile).toHaveBeenCalledTimes(2)
  })

  test('should ensure connection before each control file', async () => {
    getControlFiles.mockReturnValueOnce(['file1', 'file2'])
    await transferFiles(transfer)
    expect(ensureConnected).toHaveBeenCalledTimes(2)
    expect(ensureConnected).toHaveBeenCalledWith(transfer.server)
  })

  test('should ensure connection before transferring file', async () => {
    const order = []
    getControlFiles.mockReturnValueOnce(['file1'])
    ensureConnected.mockImplementationOnce(async () => { order.push('ensureConnected') })
    transferFile.mockImplementationOnce(async () => { order.push('transferFile') })
    await transferFiles(transfer)
    expect(order).toEqual(['ensureConnected', 'transferFile'])
  })

  test('should continue to next file if ensureConnected fails', async () => {
    getControlFiles.mockReturnValueOnce(['file1', 'file2'])
    ensureConnected.mockRejectedValueOnce(new Error('reconnect failed'))
    await transferFiles(transfer)
    expect(transferFile).toHaveBeenCalledTimes(1)
    expect(transferFile).toHaveBeenCalledWith(transfer, 'file2')
  })

  test('should log error when a transfer fails', async () => {
    getControlFiles.mockReturnValueOnce(['file1'])
    transferFile.mockRejectedValueOnce(new Error('boom'))
    await transferFiles(transfer)
    expect(console.error).toHaveBeenCalledWith('Transfer failed for control file file1:', expect.any(Error))
  })

  test('should not throw when a transfer fails', async () => {
    getControlFiles.mockReturnValueOnce(['file1'])
    transferFile.mockRejectedValueOnce(new Error('boom'))
    await expect(transferFiles(transfer)).resolves.toBeUndefined()
  })

  test('should not disconnect when a transfer fails', async () => {
    getControlFiles.mockReturnValueOnce(['file1', 'file2'])
    transferFile.mockRejectedValueOnce(new Error('boom'))
    await transferFiles(transfer)
    expect(disconnect).not.toHaveBeenCalled()
  })

  test('should throw if getting control files fails', async () => {
    getControlFiles.mockRejectedValueOnce(new Error('list failed'))
    await expect(transferFiles(transfer)).rejects.toThrow('list failed')
    expect(transferFile).not.toHaveBeenCalled()
  })
})
