import React, { useState } from 'react'
import colors from '../../constants/colors'
import { Star, Ban, ZoomIn, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog'

const MEDIA_BASE = import.meta.env.VITE_API_URL ?? ''
export const mediaUrl = (p) => (!p ? null : p.startsWith('http') ? p : `${MEDIA_BASE}${p}`)

// Adjust this to match how your backend marks a blacklisted account
export const isBlacklisted = (profile) =>
    profile?.is_blacklisted === true ||
    String(profile?.status ?? '').toLowerCase() === 'blacklisted'

export function Field({ label, children }) {
    return (
        <div className="min-w-0">
            <dt className="text-xs opacity-60">{label}</dt>
            <dd className="break-words text-sm font-medium">
                {children === null || children === undefined || children === '' ? '—' : children}
            </dd>
        </div>
    )
}

/**
 * Full-size image viewer. Opens on top of the profile modal.
 */
export function ImageLightbox({ open, onOpenChange, src, alt }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[95vh] w-auto max-w-[95vw] gap-0 border-0 bg-black/90 p-2 sm:max-w-4xl [&>button]:text-white">
                <DialogTitle className="sr-only">{alt || 'Photo'}</DialogTitle>
                <DialogDescription className="sr-only">Enlarged photo</DialogDescription>
                <img
                    src={src}
                    alt={alt}
                    className="mx-auto max-h-[85vh] w-auto max-w-full rounded-md object-contain"
                />
            </DialogContent>
        </Dialog>
    )
}

export function Photo({ src, label }) {
    const [failed, setFailed] = useState(false)
    const [zoomed, setZoomed] = useState(false)
    const url = mediaUrl(src)

    return (
        <div className="space-y-1">
            <p className="text-xs opacity-60">{label}</p>
            {url && !failed ? (
                <>
                    <button
                        type="button"
                        onClick={() => setZoomed(true)}
                        title="Click to enlarge"
                        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-lg"
                    >
                        <img
                            src={url}
                            alt={label}
                            loading="lazy"
                            onError={() => setFailed(true)}
                            className="h-28 w-full rounded-lg border object-cover transition group-hover:brightness-90"
                            style={{ borderColor: colors.border }}
                        />
                        <ZoomIn
                            size={20}
                            className="absolute right-2 top-2 text-white opacity-0 drop-shadow transition group-hover:opacity-100"
                        />
                    </button>
                    <ImageLightbox open={zoomed} onOpenChange={setZoomed} src={url} alt={label} />
                </>
            ) : (
                <div
                    className="flex h-28 w-full items-center justify-center rounded-lg border text-xs opacity-60"
                    style={{ borderColor: colors.border }}
                >
                    No photo
                </div>
            )}
        </div>
    )
}

export function Stat({ label, value }) {
    return (
        <div
            className="rounded-lg px-3 py-2 text-center"
            style={{ backgroundColor: colors.background }}
        >
            <p className="text-lg font-semibold" style={{ color: colors.secondary }}>
                {value ?? 0}
            </p>
            <p className="text-xs opacity-60">{label}</p>
        </div>
    )
}

function Stars({ rating }) {
    const filled = Math.round(Number(rating) || 0)
    return (
        <div className="flex items-center gap-3" title={rating ? `Rating ${rating}` : 'No rating yet'}>
            {[1, 2, 3, 4, 5].map((n) => (
                <Star
                    key={n}
                    className="h-5 w-5"
                    fill="currentColor"
                    style={{ opacity: n <= filled ? 1 : 0.3 }}
                />
            ))}
        </div>
    )
}

/**
 * Large centered profile header: big round photo, bold name, star rating.
 * Render the name with `titleSlot` so it can be a DialogTitle (accessibility).
 * Clicking the photo opens it enlarged.
 */
export function ProfileHeader({ name, src, rating, titleSlot }) {
    const [failed, setFailed] = useState(false)
    const [zoomed, setZoomed] = useState(false)
    const url = mediaUrl(src)

    const initials = (name || '')
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()

    return (
        <div
            className="flex flex-col items-center gap-3 px-6 pb-6 pt-10"
            style={{
                backgroundColor: colors.secondary,
                color: colors.onPrimary ?? '#FFF8E7',
            }}
        >
            {url && !failed ? (
                <>
                    <button
                        type="button"
                        onClick={() => setZoomed(true)}
                        title="Click to enlarge"
                        className="cursor-zoom-in rounded-full transition hover:brightness-90"
                    >
                        <img
                            src={url}
                            alt={name}
                            onError={() => setFailed(true)}
                            className="h-36 w-36 rounded-full border-4 object-cover"
                            style={{ borderColor: 'rgba(255,255,255,0.85)' }}
                        />
                    </button>
                    <ImageLightbox open={zoomed} onOpenChange={setZoomed} src={url} alt={name} />
                </>
            ) : (
                <div
                    className="flex h-36 w-36 items-center justify-center rounded-full border-4 text-4xl font-semibold"
                    style={{
                        borderColor: 'rgba(255,255,255,0.85)',
                        backgroundColor: colors.background,
                        color: colors.secondary,
                    }}
                >
                    {initials || '?'}
                </div>
            )}

            <div className="text-center text-2xl font-bold leading-tight">{titleSlot}</div>
            <Stars rating={rating} />
        </div>
    )
}

/**
 * Two-step button that either blacklists an account or removes it from the
 * blacklist, depending on `blacklisted`. `onConfirm` may be async.
 */
export function BlacklistButton({ onConfirm, blacklisted = false }) {
    const [asking, setAsking] = useState(false)
    const [busy, setBusy] = useState(false)

    const text = blacklisted
        ? { label: 'Remove from blacklist', yes: 'Yes, remove', busy: 'Removing…', Icon: ShieldCheck }
        : { label: 'Blacklist', yes: 'Yes, blacklist', busy: 'Blacklisting…', Icon: Ban }

    const confirm = async () => {
        setBusy(true)
        try {
            await onConfirm()
            setAsking(false)
        } finally {
            setBusy(false)
        }
    }

    if (!asking) {
        return (
            <Button
                variant={blacklisted ? 'outline' : 'destructive'}
                className="gap-2"
                onClick={() => setAsking(true)}
            >
                <text.Icon size={16} />
                {text.label}
            </Button>
        )
    }

    return (
        <div className="flex items-center gap-2">
            <span className="text-sm opacity-70">Are you sure?</span>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => setAsking(false)}>
                Cancel
            </Button>
            <Button
                variant={blacklisted ? 'default' : 'destructive'}
                size="sm"
                disabled={busy}
                onClick={confirm}
            >
                {busy ? text.busy : text.yes}
            </Button>
        </div>
    )
}