// An interrupted fetch (including a broken response body) rejects with TypeError.
// The 3D loader keeps that error as the cause. Do not retry an HTTP refusal,
// an abort, a resource limit or a decoding error.
export async function retryTransfer(read) {
  try {
    return await read();
  } catch (error) {
    const cause = error?.code === 'WORLD3D_RESOURCE_FAILED' ? error.cause : error;
    if (!(cause instanceof TypeError) || globalThis.navigator?.onLine === false) throw error;
    return read();
  }
}
