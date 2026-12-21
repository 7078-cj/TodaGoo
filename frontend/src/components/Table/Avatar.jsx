import React, { useState } from 'react'
import colors from '../../constants/colors'

export default function Avatar({ name = '', src }) {
    const [imageError, setImageError] = useState(false)

    const initials = name
        .split(' ')
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()

    if (src && !imageError) {
        return (
            <img
                src={src}
                alt={name}
                onError={() => setImageError(true)}
                className="w-9 h-9 rounded-full object-cover shrink-0"
            />
        )
    }

    return (
        <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
            style={{
                backgroundColor: colors.background,
                color: colors.secondary,
            }}
        >
            {initials || '?'}
        </div>
    )
}