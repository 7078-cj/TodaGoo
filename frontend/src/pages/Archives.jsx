import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { getArchives } from "../api/incident_reports"; 
import ArchiveCard from "../components/ArchiveCard";
import { TYPE_LABELS } from "../components/ArchiveCard";

export default function Archives() {
    const [archives, setArchives] = useState([]);
    const [type, setType] = useState("");
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
        setLoading(true);
        setError(null);
        try {
            const params = { page };
            if (type) params.type = type;

            const res = await getArchives(params);
            if (cancelled) return;

            // Works for both paginated ({ results, next }) and plain-array responses
            const items = res?.results ?? res ?? [];
            setArchives(Array.isArray(items) ? items : []);
            setHasNext(Boolean(res?.next));
        } catch (e) {
            if (!cancelled) setError("Failed to load archives.");
        } finally {
            if (!cancelled) setLoading(false);
        }
        }

        load();
        return () => {
        cancelled = true;
        };
    }, [type, page]);

    const changeType = (t) => {
        setType(t);
        setPage(1);
    };

    return (
        <div className="space-y-4">
        {/* Type filter */}
        <div className="flex flex-wrap gap-2">
            <Button
            size="sm"
            variant={type === "" ? "default" : "outline"}
            onClick={() => changeType("")}
            >
            All
            </Button>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
            <Button
                key={value}
                size="sm"
                variant={type === value ? "default" : "outline"}
                onClick={() => changeType(value)}
            >
                {label}
            </Button>
            ))}
        </div>

        {loading && <p className="text-sm text-muted-foreground">Loading archives…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}

        {!loading && !error && archives.length === 0 && (
            <p className="text-sm text-muted-foreground">No archived records found.</p>
        )}

        <div className="grid gap-3">
            {archives.map((a) => (
            <ArchiveCard key={a.id} archive={a} />
            ))}
        </div>

        {/* Pagination */}
        {(page > 1 || hasNext) && (
            <div className="flex items-center justify-between">
            <Button
                variant="outline"
                size="sm"
                disabled={page === 1 || loading}
                onClick={() => setPage((p) => p - 1)}
            >
                Previous
            </Button>
            <span className="text-sm text-muted-foreground">Page {page}</span>
            <Button
                variant="outline"
                size="sm"
                disabled={!hasNext || loading}
                onClick={() => setPage((p) => p + 1)}
            >
                Next
            </Button>
            </div>
        )}
        </div>
    );
}