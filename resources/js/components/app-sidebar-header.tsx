import { Breadcrumbs } from '@/components/breadcrumbs';
import { SidebarTrigger } from '@/components/ui/sidebar';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

import { useEffect, useState } from "react"
import { Clock } from "lucide-react"

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    return (
        <header className="bg-background/95 supports-[backdrop-filter]:bg-background/80 z-30 flex h-16 shrink-0 items-center justify-between border-b px-4 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">

            {/* LEFT SIDE */}
            <div className="flex min-w-0 items-center gap-2">
                <SidebarTrigger className="-ml-1 text-[#0b7d78] hover:bg-[#8fb9bc] hover:text-black" />

                <div className="hidden h-6 w-px bg-slate-200 md:block" />

                <div className="min-w-0 text-slate-600">
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>

                <div className="flex justify-between items-center">

                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            Job Order
                        </h1>

                        <p className="text-muted-foreground">
                            Manage and monitor job orders.
                        </p>
                    </div>

                </div>
            </div>

            {/* RIGHT SIDE */}
            <div className="flex items-center gap-3">
                <LiveClock />
            </div>
        </header>
    );
}

function LiveClock() {
    const [time, setTime] = useState(new Date())

    useEffect(() => {
        const timer = setInterval(() => {
            setTime(new Date())
        }, 1000)

        return () => clearInterval(timer)
    }, [])

    return (
        <div className="px-4 py-2 text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#0b7d78]" />

            <span className="text-black">
                {time.toLocaleDateString([], {
                    month: "short",
                    day: "2-digit",
                    year: "numeric",
                })}
            </span>

            <span className="text-black">|</span>

            <span className="text-black">
                {time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
        </div>
    )
}
