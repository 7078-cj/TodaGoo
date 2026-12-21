import React from 'react'

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog'

import {
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from '@/components/ui/tabs'

import {
    Field,
    Photo,
    Stat,
    ProfileHeader,
    BlacklistButton,
    isBlacklisted,
} from './ProfileParts'

import UserActivitySection from './UserActivitySection'

function DriverProfileModal({
    open,
    onOpenChange,
    user,
    onToggleBlacklist,
}) {
    if (!user) return null

    const profile = user.driver_profile ?? user

    const fullName =
        [user.first_name, user.last_name].filter(Boolean).join(' ') ||
        user.username

    const blacklisted = isBlacklisted(profile)

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto p-0 sm:max-w-xl [&>button]:text-white">
                <ProfileHeader
                    name={fullName}
                    src={profile.profile_picture}
                    rating={profile.rating}
                    titleSlot={
                        <>
                            <DialogTitle className="text-2xl font-bold">
                                {fullName}
                            </DialogTitle>

                            <DialogDescription className="text-sm font-normal opacity-80">
                                @{user.username}
                            </DialogDescription>
                        </>
                    }
                />

                <Tabs defaultValue="details" className="flex w-full flex-col gap-0">
                    <TabsList className="flex h-auto w-full flex-row justify-start gap-0 rounded-none bg-[#075B4E] p-0">
                        <TabsTrigger
                            value="details"
                            className="h-auto flex-1 rounded-none border-b-4 border-transparent bg-transparent px-3 py-3 text-base font-normal text-white/80 shadow-none data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Details
                        </TabsTrigger>

                        <TabsTrigger
                            value="reports"
                            className="h-auto flex-1 rounded-none border-b-4 border-transparent bg-transparent px-3 py-3 text-base font-normal text-white/80 shadow-none data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Reports
                        </TabsTrigger>

                        <TabsTrigger
                            value="bookings"
                            className="h-auto flex-1 rounded-none border-b-4 border-transparent bg-transparent px-3 py-3 text-base font-normal text-white/80 shadow-none data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Bookings
                        </TabsTrigger>
                    </TabsList>

                    <div className="space-y-5 p-6">
                        <TabsContent value="details" className="mt-0 space-y-5">
                            <div className="grid grid-cols-2 gap-2">
                                <Stat
                                    label="Reports"
                                    value={user.reports_count}
                                />

                                <Stat
                                    label="At fault"
                                    value={user.driver_fault_count}
                                />
                            </div>

                            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <Field label="Contact number">
                                    {profile.contact_number}
                                </Field>

                                <Field label="Status">
                                    <span className="capitalize">
                                        {profile.status}
                                    </span>
                                </Field>

                                <Field label="TODA number">
                                    {profile.toda_number}
                                </Field>

                                <Field label="Vehicle plate">
                                    {profile.vehicle_plate}
                                </Field>

                                <div className="sm:col-span-2">
                                    <Field label="Address">
                                        {profile.address}
                                    </Field>
                                </div>
                            </dl>

                            <div className="grid grid-cols-2 gap-3">
                                <Photo
                                    src={profile.vehicle_front_picture}
                                    label="Vehicle front"
                                />

                                <Photo
                                    src={profile.vehicle_back_picture}
                                    label="Vehicle back"
                                />
                            </div>
                        </TabsContent>

                        <TabsContent value="reports" className="mt-0">
                            <UserActivitySection
                                userId={user.id}
                                section="reports"
                            />
                        </TabsContent>

                        <TabsContent value="bookings" className="mt-0">
                            <UserActivitySection
                                userId={user.id}
                                section="bookings"
                            />
                        </TabsContent>

                        {onToggleBlacklist && (
                            <div className="flex items-center justify-between gap-3 border-t pt-4">
                                <p className="text-sm font-medium text-destructive">
                                    {blacklisted
                                        ? 'This account is blacklisted.'
                                        : ''}
                                </p>

                                <BlacklistButton
                                    blacklisted={blacklisted}
                                    onConfirm={async () => {
                                        await onToggleBlacklist(
                                            user,
                                            !blacklisted
                                        )

                                        onOpenChange(false)
                                    }}
                                />
                            </div>
                        )}
                    </div>
                </Tabs>
            </DialogContent>
        </Dialog>
    )
}

export default DriverProfileModal