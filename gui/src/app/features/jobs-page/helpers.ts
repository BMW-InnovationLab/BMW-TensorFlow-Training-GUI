/**
 * Hides items while they are being removed, also in an answer that was requested before the removal.
 */
export class PendingRemovals {
    private readonly names = new Set<string>();
    private readonly finished = new Set<string>();

    public start(name: string): void {
        this.names.add(name);
        this.finished.delete(name);
    }

    public finish(name: string): void {
        this.finished.add(name);
    }

    public fail(name: string): void {
        this.names.delete(name);
    }

    public beforeRequest(): void {
        this.finished.forEach(name => this.names.delete(name));
        this.finished.clear();
    }

    public includes(name: string): boolean {
        return this.names.has(name);
    }
}

export function getKeywords(query: string): string[] {
    return query.trim().toLowerCase().split(/\s+/);
}
