import { useState } from "react";
import { ChevronDown, ChevronUp, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ArchiveDataView from "./ArchiveDataView";

export const TYPE_LABELS = {
    driver: "Driver",
    passenger: "Passenger",
    booking: "Booking",
    incident_report: "Incident Report",
    boundaries: "Boundaries",
    toda_station: "TODA Station",
    booking_settings: "Booking Settings",
};

// A few key fields to preview on the card, per archive type
const SUMMARY_FIELDS = {
    driver: ["username", "vehicle_plate", "toda_number", "status"],
    passenger: ["username", "contact_number", "status"],
    incident_report: ["status", "severity", "verdict"],
    boundaries: ["name"],
    toda_station: ["name"],
    booking_settings: [],
    booking: ["status"],
};

const formatDate = (iso) =>
    new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

const formatLabel = (key) => key.replace(/_/g, " ");

const formatValue = (value) => {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "Yes" : "No";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
};

export default function ArchiveCard({ archive }) {
    const [open, setOpen] = useState(false);
    const { name, description, type, action, foreign_id, data, created_at } = archive;

    const isDelete = action === "delete";
    const summaryKeys = SUMMARY_FIELDS[type] ?? [];
    const summary = summaryKeys.filter((k) => data?.[k] !== undefined && data?.[k] !== null);

    return (
        <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
            <div className="min-w-0">
            <h3 className="truncate text-base font-semibold">{name}</h3>
            <p className="text-xs text-muted-foreground">
                {formatDate(created_at)} · ID #{foreign_id}
            </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
            <Badge variant="outline">{TYPE_LABELS[type] ?? type}</Badge>
            <Badge variant={isDelete ? "destructive" : "secondary"} className="gap-1">
                {isDelete ? <Trash2 size={12} /> : <Pencil size={12} />}
                {isDelete ? "Deleted" : "Updated"}
            </Badge>
            </div>
        </CardHeader>

        <CardContent className="space-y-3">
            {description && <p className="text-sm text-muted-foreground">{description}</p>}

            {summary.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {summary.map((k) => (
                <span key={k}>
                    <span className="capitalize text-muted-foreground">{formatLabel(k)}: </span>
                    {formatValue(data[k])}
                </span>
                ))}
            </div>
            )}

            {data && Object.keys(data).length > 0 && (
            <>
                <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2"
                onClick={() => setOpen((o) => !o)}
                >
                {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                <span className="ml-1">{open ? "Hide details" : "View details"}</span>
                </Button>

                {open && <ArchiveDataView data={data} />}
            </>
            )}
        </CardContent>
        </Card>
    );
}