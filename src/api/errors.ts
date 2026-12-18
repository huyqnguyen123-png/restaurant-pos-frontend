// Turns a failed API call into a message that says what actually went wrong,
// so "wrong API key" is not reported as "check your connection".
export function describeApiError(error: any): { title: string; message: string } {
  const status = error?.response?.status;
  if (status === 401) {
    return {
      title: 'Wrong API key',
      message:
        'The backend rejected the API key on this device. Open Settings > API key and paste the same key as POS_API_KEY on the backend.',
    };
  }
  if (status) {
    return { title: 'Server error', message: `The backend answered with error ${status}. Try again in a moment.` };
  }
  return {
    title: 'No connection',
    message: 'Could not reach the backend. Check the internet connection and the backend address in Settings.',
  };
}
