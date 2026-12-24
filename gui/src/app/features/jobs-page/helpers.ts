export function getKeywords(query: string): string[] {
    return query.trim().toLowerCase().split(/\s+/);
}
