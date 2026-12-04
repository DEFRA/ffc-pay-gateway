jest.mock('../../app/config/transfer', () => ({ totalRetries: 1, retryInterval: 1 }))
const { retry } = require('../../app/retry')
let mockFunction

describe('retry', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFunction = jest.fn().mockResolvedValue('success')
  })

  test('should retry as specified in config', async () => {
    await retry(mockFunction)
    expect(mockFunction).toHaveBeenCalledTimes(1)
  })

  test('should throw error if retries exceeded', async () => {
    mockFunction.mockImplementation(() => { throw new Error() })
    await expect(retry(mockFunction)).rejects.toThrow()
  })

  test('calls function', async () => {
    await retry(mockFunction)
    expect(mockFunction).toHaveBeenCalled()
  })

  test('calls function once if successful', async () => {
    await retry(mockFunction)
    expect(mockFunction).toHaveBeenCalledTimes(1)
  })

  test('retries function call once if fails', async () => {
    mockFunction.mockRejectedValueOnce('error')
    mockFunction.mockResolvedValueOnce('success')
    await retry(mockFunction)
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })

  test('retries function call up to maximum retries', async () => {
    mockFunction.mockRejectedValue('error')
    try {
      await retry(mockFunction, 1)
    } catch { }
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })

  test('does not retry if error code is non-retryable (FileNotFound)', async () => {
    const err = new Error('FileNotFound')
    err.code = 2
    mockFunction.mockRejectedValue(err)
    await expect(retry(mockFunction, 3, 1)).rejects.toThrow('FileNotFound')
    expect(mockFunction).toHaveBeenCalledTimes(1)
  })

  test('retries if error code is not in non-retryable set', async () => {
    const err = new Error('Other')
    err.code = 4
    mockFunction.mockRejectedValueOnce(err)
    mockFunction.mockResolvedValueOnce('success')
    const result = await retry(mockFunction, 1, 1)
    expect(result).toBe('success')
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })

  test('retries if error code is a string matching a non-retryable number', async () => {
    const err = new Error('String code')
    err.code = '2'
    mockFunction.mockRejectedValueOnce(err)
    mockFunction.mockResolvedValueOnce('success')
    await retry(mockFunction, 1, 1)
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })

  test('retries if error has no code', async () => {
    mockFunction.mockRejectedValueOnce(new Error('no code'))
    mockFunction.mockResolvedValueOnce('success')
    await retry(mockFunction, 1, 1)
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })

  test('throws non-retryable error without waiting for remaining retries', async () => {
    const err = new Error('FileNotFound')
    err.code = 2
    mockFunction.mockRejectedValueOnce(new Error('transient'))
    mockFunction.mockRejectedValueOnce(err)
    await expect(retry(mockFunction, 5, 1)).rejects.toThrow('FileNotFound')
    expect(mockFunction).toHaveBeenCalledTimes(2)
  })
})
