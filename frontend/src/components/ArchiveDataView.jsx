import { MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Where /media/... files are served from (adjust to your env variable)
const MEDIA_BASE = import.meta.env.VITE_BASE_URL ?? "";

const label = (k) => k.replace(/_/g, " ");
const mediaUrl = (p) => (p.startsWith("http") ? p : `${MEDIA_BASE}${p}`);
const isImagePath = (v) =>
    typeof v === "string" && /\.(png|jpe?g|gif|webp)$/i.test(v.split("?")[0]);
const isIsoDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v);
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isLatLng = (v) => isObject(v) && "lat" in v && "lng" in v;
const isComplex = (v) =>
    (isObject(v) && !isLatLng(v)) ||
    (Array.isArray(v) && v.some((i) => i !== null && typeof i === "object"));

const fmtDate = (iso) =>
    new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

const Empty = ({ children = "—" }) => (
    <span className="text-muted-foreground">{children}</span>
);

function Thumb({ src }) {
    return (
        <a href={mediaUrl(src)} target="_blank" rel="noreferrer">
        <img
            src={mediaUrl(src)}
            alt=""
            loading="lazy"
            className="h-16 w-16 rounded-md border object-cover"
        />
        </a>
    );
}

function LatLng({ value }) {
    const { lat, lng } = value;
    return (
        <a
        href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
        >
        <MapPin size={12} />
        {Number(lat).toFixed(5)}, {Number(lng).toFixed(5)}
        </a>
    );
}

// Boundary polygons: show a count instead of thousands of coordinates
function PolygonSummary({ value }) {
    const points = Array.isArray(value)
        ? value.reduce((n, ring) => n + (Array.isArray(ring) ? ring.length : 0), 0)
        : 0;
    return <span>Polygon with {points} points</span>;
}

// driver / passenger objects inside a booking
function PersonBlock({ person }) {
    const name = [person.first_name, person.last_name].filter(Boolean).join(" ");
    return (
        <div className="flex items-center gap-3 rounded-md border bg-background p-2">
        {person.profile_picture && <Thumb src={person.profile_picture} />}
        <div className="min-w-0 text-sm">
            <p className="font-medium">
            {name || person.username}{" "}
            <span className="font-normal text-muted-foreground">@{person.username}</span>
            </p>
            {person.contact_number && <p>{person.contact_number}</p>}
            {person.vehicle_plate && (
            <p>
                {person.vehicle_plate}
                {person.toda_number ? ` · TODA ${person.toda_number}` : ""}
            </p>
            )}
            {person.rating && <p className="text-muted-foreground">Rating {person.rating}</p>}
        </div>
        </div>
    );
}

function Nested({ value }) {
    return (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-md border bg-background p-3 sm:grid-cols-2">
        {Object.entries(value).map(([k, v]) => (
            <div key={k} className={`min-w-0 ${isComplex(v) ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs capitalize text-muted-foreground">{label(k)}</dt>
            <dd className="break-words text-sm">
                <Value name={k} value={v} />
            </dd>
            </div>
        ))}
        </dl>
    );
}

function Value({ name, value }) {
    if (value === null || value === undefined || value === "") return <Empty />;
    if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
    if (typeof value === "number") return <>{value}</>;

    if (name === "area") return <PolygonSummary value={value} />;

    if (typeof value === "string") {
        if (isImagePath(value)) return <Thumb src={value} />;
        if (isIsoDate(value)) return <>{fmtDate(value)}</>;
        return <>{value}</>;
    }

    if (Array.isArray(value)) {
        if (value.length === 0) return <Empty>None</Empty>;
        // primitives (tags, incident_types...) become badges
        if (value.every((i) => i === null || typeof i !== "object")) {
        return (
            <div className="flex flex-wrap gap-1">
            {value.map((i, idx) => (
                <Badge key={idx} variant="secondary" className="capitalize">
                {String(i).replace(/_/g, " ")}
                </Badge>
            ))}
            </div>
        );
        }
        // lists of objects (stops, ratings, evidence...)
        return (
        <div className="space-y-2">
            {value.map((item, idx) => (
            <Value key={item?.id ?? idx} name={name} value={item} />
            ))}
        </div>
        );
    }

    if (isLatLng(value)) return <LatLng value={value} />;
    if ((name === "driver" || name === "passenger") && value.username) {
        return <PersonBlock person={value} />;
    }
    return <Nested value={value} />;
    }

    export default function ArchiveDataView({ data }) {
    return (
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-md border bg-muted/40 p-3 sm:grid-cols-2">
        {Object.entries(data).map(([k, v]) => (
            <div key={k} className={`min-w-0 ${isComplex(v) ? "sm:col-span-2" : ""}`}>
            <dt className="text-xs capitalize text-muted-foreground">{label(k)}</dt>
            <dd className="break-words text-sm">
                <Value name={k} value={v} />
            </dd>
            </div>
        ))}
        </dl>
    );
}