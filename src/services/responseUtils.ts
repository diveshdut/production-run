const xssiPrefix = '&&&START&&&';

export function stripXssiPrefix(value: string): string {
  return value.startsWith(xssiPrefix) ? value.slice(xssiPrefix.length) : value;
}

export async function readJsonResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  return text ? JSON.parse(stripXssiPrefix(text)) : null;
}
