import React from 'react'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog'
import { Field, Stat, ProfileHeader, BlacklistButton, isBlacklisted } from './ProfileParts'

function PassengerProfileModal({ open, onOpenChange, user, onToggleBlacklist }) {
    if (!user) return null

    // works with the nested serializer (passenger_profile) and the flat read serializer
    const profile = user.passenger_profile ?? user
    const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username
    const blacklisted = isBlacklisted(profile)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-lg [&>button]:text-white">
                <ProfileHeader
                    name={fullName}
                    src={profile.profile_picture}
                    rating={profile.rating}
                    titleSlot={
                        <>
                            <DialogTitle className="text-2xl font-bold">{fullName}</DialogTitle>
                            <DialogDescription className="text-sm font-normal opacity-80">
                                @{user.username}
                            </DialogDescription>
                        </>
                    }
                />

                <div className="space-y-5 p-6">
                    <div className="grid grid-cols-2 gap-2">
                        <Stat label="Reports" value={user.reports_count} />
                        <Stat label="At fault" value={user.passenger_fault_count} />
                    </div>

                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Field label="Contact number">{profile.contact_number}</Field>
                        <Field label="Status">
                            <span className="capitalize">{profile.status}</span>
                        </Field>
                        <div className="sm:col-span-2">
                            <Field label="Address">{profile.address}</Field>
                        </div>
                        <Field label="Emergency contact">{profile.emergency_contact_name}</Field>
                        <Field label="Emergency number">{profile.emergency_contact_number}</Field>
                    </dl>

                    {onToggleBlacklist && (
                        <div className="flex items-center justify-between gap-3 border-t pt-4">
                            <p className="text-sm font-medium text-destructive">
                                {blacklisted ? 'This account is blacklisted.' : ''}
                            </p>
                            <BlacklistButton
                                blacklisted={blacklisted}
                                onConfirm={async () => {
                                    // true = blacklist it, false = remove it from the blacklist
                                    await onToggleBlacklist(user, !blacklisted)
                                    onOpenChange(false)
                                }}
                            />
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    )
}

export default PassengerProfileModal