import { Head, router, usePage } from "@inertiajs/react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, PaginationEllipsis } from "@/components/ui/pagination"

import { ClipboardList, CircleAlert, RefreshCcw, Search, CircleX, CircleCheck, MessageSquare } from "lucide-react"

import { useEffect, useMemo, useState } from "react"

import type { JobOrder } from "@/types/job-order";

import JobOrderDialog from "@/components/joborder/jo-dialog"
import CommentsDialog from "@/components/joborder/comments-dialog"

interface Props {
    jobOrders: JobOrder[]
}

export default function JobOrderPage({
    jobOrders
}: Props) {

    const [search, setSearch] = useState("")
    const [rowsPerPage, setRowsPerPage] = useState(10)
    const [currentPage, setCurrentPage] = useState(1)

    const [selectedStatus, setSelectedStatus] = useState<string>("pending")
    const [selectedJob, setSelectedJob] = useState<JobOrder | null>(null)
    const [open, setOpen] = useState(false)

    const page = usePage();

    const currentUserName =
        (page.props.auth as any)?.user?.full_name ||
        (page.props.auth as any)?.user?.name;

    const isPending = selectedStatus === "pending"
    const isInProgress = selectedStatus === "in progress"
    const isForReview = selectedStatus === "for review"
    const isResolved = selectedStatus === "resolved"

    const isCancelled = selectedStatus === "others"

    const [commentsOpen, setCommentsOpen] = useState(false)
    const [selectedCommentJob, setSelectedCommentJob] =
        useState<JobOrder | null>(null);

    const isCommentViewOnly =
        selectedCommentJob
            ? selectedCommentJob.personnel !== currentUserName
            : true;

    const showMessageColumn =
        !isPending && !isCancelled

    const [activeTab, setActiveTab] = useState("queue");

    // UPDATED: Treat "accomplished" identically to "for review"
    const normalizeStatus = (status: string) => {
        const normalized = status
            ?.toLowerCase()
            .replace(/\s+/g, " ")
            .trim()
            
        return normalized === "accomplished" ? "for review" : normalized
    }

    const acceptedJobs = useMemo(() => {

        const statuses = [
            "in progress",
            "for review",
            "resolved",
        ];

        return jobOrders.filter(
            (job) =>
                job.personnel === currentUserName &&
                statuses.includes(normalizeStatus(job.status))
        );

    }, [jobOrders, currentUserName]);

    const filteredAcceptedJobs = useMemo(() => {
        const searchValue = search.toLowerCase()

        return acceptedJobs.filter((job) =>
            (job.jobOrderNo ?? "").toLowerCase().includes(searchValue) ||
            (job.fullName ?? "").toLowerCase().includes(searchValue) ||
            (job.requestType ?? "").toLowerCase().includes(searchValue) ||
            (job.status ?? "").toLowerCase().includes(searchValue)
        )
    }, [acceptedJobs, search])

    const acceptedTotalPages = Math.ceil(
        filteredAcceptedJobs.length / rowsPerPage
    )

    const paginatedAcceptedJobs = useMemo(() => {
        const start = (currentPage - 1) * rowsPerPage

        return filteredAcceptedJobs.slice(
            start,
            start + rowsPerPage
        )
    }, [filteredAcceptedJobs, currentPage, rowsPerPage])

    const myActiveJobsCount = useMemo(() => {
        return jobOrders.filter(
            (job) =>
                job.personnel === currentUserName &&
                ["in progress", "for review"].includes(
                    normalizeStatus(job.status)
                )
        ).length;
    }, [jobOrders, currentUserName]);

    const pendingQueueCount = useMemo(() => {
        return jobOrders.filter(
            (job) => normalizeStatus(job.status) === "pending"
        ).length;
    }, [jobOrders]);

    const sharedTabClass =
        "group relative z-10 -mb-[2px] flex items-center gap-2 rounded-none rounded-t-md border-t border-r border-[#0b7d78]/30 first:border-l bg-[#0b7d78]/10 px-6 py-3 text-sm font-semibold text-[#0b7d78] transition-all hover:bg-[#0b7d78]/20 data-[state=active]:border-[#0b7d78] data-[state=active]:bg-gradient-to-b data-[state=active]:from-[#0b7d78] data-[state=active]:to-[#0b7d78] data-[state=active]:text-white data-[state=active]:shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]";

    useEffect(() => {
        if (activeTab === "queue") {
            setSelectedStatus("pending")
            setCurrentPage(1)
        }
    }, [activeTab])

    /* AUTO REFRESH TABLE DATA */
    useEffect(() => {

        const interval = setInterval(() => {

            router.reload({
                only: ['jobOrders'],
            })

        }, 1000)

        return () => clearInterval(interval)

    }, [])

    useEffect(() => {

        if (!open || !selectedJob) return;

        router.post(
            `/joborder/${selectedJob.id}/mark-read`
        );

    }, [open, selectedJob]);

    useEffect(() => {
        if (activeTab !== "accepted") return

        const maxPage = Math.max(
            1,
            Math.ceil(
                filteredAcceptedJobs.length / rowsPerPage
            )
        )

        if (currentPage > maxPage) {
            setCurrentPage(maxPage)
        }
    }, [
        filteredAcceptedJobs.length,
        rowsPerPage,
        currentPage,
        activeTab
    ])

    const getDateOnly = (dateString: string) => {
        if (!dateString) return ""
        return dateString.slice(0, 10)
    }

    const today = new Date().toLocaleDateString("en-CA") // YYYY-MM-DD (local time PH)

    const isToday = (dateString: string) => {
        return getDateOnly(dateString) === today
    }

    /* SEARCH FILTER */
    const filteredJobOrders = useMemo(() => {

        const searchValue = search.toLowerCase()

        const priorityOrder: Record<string, number> = {
            critical: 1,
            high: 2,
            normal: 3,
            low: 4,
        }

        const filtered = jobOrders.filter((job) => {

            const matchesSearch =
                (job.jobOrderNo ?? "").toLowerCase().includes(searchValue) ||
                (job.fullName ?? "").toLowerCase().includes(searchValue) ||
                (job.bioId ?? "").toLowerCase().includes(searchValue) ||
                (job.position ?? "").toLowerCase().includes(searchValue) ||
                (job.section ?? "").toLowerCase().includes(searchValue) ||
                (job.date ?? "").toLowerCase().includes(searchValue) ||
                (job.requestType ?? "").toLowerCase().includes(searchValue) ||
                (job.priority ?? "").toLowerCase().includes(searchValue) ||
                (job.personnel ?? "").toLowerCase().includes(searchValue) ||
                (job.status ?? "").toLowerCase().includes(searchValue)

            const status = normalizeStatus(job.status)

            const matchesStatus =
                selectedStatus === "all" ||
                (selectedStatus === "others"
                    ? (status.includes("correction") || status === "cancelled")
                    : status === selectedStatus)

            return matchesSearch && matchesStatus
        })

        // Sort Pending jobs by Priority
        if (selectedStatus === "pending") {

            filtered.sort((a, b) => {

                const aToday = isToday(a.date)
                const bToday = isToday(b.date)

                // Today's requests first
                if (aToday && !bToday) return -1
                if (!aToday && bToday) return 1

                const aPriority =
                    priorityOrder[a.priority?.toLowerCase() ?? ""] ?? 999

                const bPriority =
                    priorityOrder[b.priority?.toLowerCase() ?? ""] ?? 999

                // Priority sorting
                if (aPriority !== bPriority) {
                    return aPriority - bPriority
                }

                // Oldest request first within same priority
                return (
                    new Date(a.date).getTime() -
                    new Date(b.date).getTime()
                )
            })
        }

        return filtered

    }, [jobOrders, search, selectedStatus])

    /* PAGINATION */
    const totalPages = Math.ceil(
        filteredJobOrders.length / rowsPerPage
    )

    const paginatedJobOrders = useMemo(() => {

        const start =
            (currentPage - 1) * rowsPerPage

        const end =
            start + rowsPerPage

        return filteredJobOrders.slice(start, end)

    }, [filteredJobOrders, currentPage, rowsPerPage])

    /* PAGE BUTTONS */
    const getPaginationPages = (
        current: number,
        total: number
    ) => {

        const pages: (number | string)[] = []

        if (total <= 7) {

            for (let i = 1; i <= total; i++) {
                pages.push(i)
            }

        } else {

            pages.push(1)

            if (current > 3) {
                pages.push("...")
            }

            for (
                let i = Math.max(2, current - 1);
                i <= Math.min(total - 1, current + 1);
                i++
            ) {
                pages.push(i)
            }

            if (current < total - 2) {
                pages.push("...")
            }

            pages.push(total)
        }

        return pages
    }

    const todaysJobs = useMemo(() => {
        return jobOrders.filter((job) =>
            getDateOnly(job.date) === today
        )
    }, [jobOrders, today])

    const statusCounts = useMemo(() => {
        const counts = {
            total: 0,
            pending: 0,
            onProcess: 0,
            forEvaluation: 0,
            accomplished: 0,
            others: 0,
        }

        todaysJobs.forEach((job) => {
            const status = normalizeStatus(job.status || "")

            counts.total++

            if (status === "pending") {
                counts.pending++
            }
            else if (status === "in progress") {
                counts.onProcess++
            }
            else if (status === "for review") {
                counts.forEvaluation++
            }
            else if (status === "resolved") {
                counts.accomplished++
            }
            else if (status.includes("correction") || status === "cancelled") {
                counts.others++
            }
        })

        return counts
    }, [todaysJobs])

    const getDisplayStatus = (status: string) => {
        return status
    }

    const formatDateTime = (dateString: string) => {
        if (!dateString) return ""

        return new Date(dateString).toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
        })
    }

    const getTimeDuration = (
        startDate?: string,
        endDate?: string
    ) => {

        if (!startDate || !endDate) return "-"

        const diff =
            new Date(endDate).getTime() -
            new Date(startDate).getTime()

        const hours = Math.floor(diff / (1000 * 60 * 60))
        const minutes = Math.floor(
            (diff % (1000 * 60 * 60)) / (1000 * 60)
        )
        const seconds = Math.floor(
            (diff % (1000 * 60)) / 1000
        )

        const parts: string[] = []

        if (hours > 0) {
            parts.push(
                `${hours} hour${hours !== 1 ? "s" : ""}`
            )
        }

        if (minutes > 0) {
            parts.push(
                `${minutes} minute${minutes !== 1 ? "s" : ""}`
            )
        }

        if (seconds > 0) {
            parts.push(
                `${seconds} second${seconds !== 1 ? "s" : ""}`
            )
        }

        if (parts.length === 0) {
            return "0 seconds"
        }

        if (parts.length === 1) {
            return parts[0]
        }

        if (parts.length === 2) {
            return `${parts[0]} and ${parts[1]}`
        }

        return `${parts[0]}, ${parts[1]} and ${parts[2]}`
    }

    const getPriorityBadge = (priority?: string) => {
        const value = priority?.toLowerCase()

        switch (value) {
            case "low":
                return (
                    <span className="font-bold text-[#2f855a]">
                        Low
                    </span>
                )

            case "normal":
                return (
                    <span className="font-bold text-[#0e718a]">
                        Normal
                    </span>
                )

            case "high":
                return (
                    <span className="font-bold text-yellow-600">
                        High
                    </span>
                )

            case "critical":
                return (
                    <span className="font-bold text-red-800">
                        Critical
                    </span>
                )

            default:
                return (
                    <span className="font-bold text-gray-500">
                        {priority?.toUpperCase()}
                    </span>
                )
        }
    }

    const getStatusBadge = (status?: string) => {
        const value = normalizeStatus(status || "")

        switch (value) {
            case "pending":
                return (
                    <span className="inline-flex items-center gap-2 font-bold text-red-800">
                        <CircleAlert className="h-4 w-4" />
                        Pending
                    </span>
                )

            case "in progress":
                return (
                    <span className="inline-flex items-center gap-2 font-bold text-[#0e718a]">
                        <RefreshCcw className="h-4 w-4" />
                        In Progress
                    </span>
                )

            case "for review":
                return (
                    <span className="inline-flex items-center gap-2 font-bold text-yellow-600">
                        <Search className="h-4 w-4" />
                        For Review
                    </span>
                )

            case "cancelled":
                return (
                    <span className="inline-flex items-center gap-2 font-bold text-muted-foreground">
                        <CircleX className="h-4 w-4" />
                        Cancelled
                    </span>
                )

            case "resolved":
                return (
                    <span className="inline-flex items-center gap-2 font-bold text-[#2f855a]">
                        <CircleCheck className="h-4 w-4" />
                        Resolved
                    </span>
                )

            default:
                return (
                    <span className="font-bold">
                        {status}
                    </span>
                )
        }
    }

    console.log(
        [...new Set(jobOrders.map(j => normalizeStatus(j.status)))]
    )

    return (

        <>
            <Head title="Job Order" />

            <div className="flex flex-col gap-6 p-6">

                <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="w-full"
                >

                    <TabsList className="flex h-auto w-full items-end justify-start rounded-none border-b-2 border-[#0b7d78] bg-transparent p-0">
                        <TabsTrigger value="queue" className={sharedTabClass}>
                            <span>Job Order Queue</span>

                            {activeTab === "accepted" && pendingQueueCount > 0 && (
                                <span
                                    className="
                                        ml-2
                                        inline-flex
                                        items-center
                                        justify-center
                                        min-w-[20px]
                                        h-5
                                        rounded-full
                                        bg-[#0b7d78]
                                        px-1.5
                                        text-[11px]
                                        font-bold
                                        text-white
                                    "
                                >
                                    {pendingQueueCount}
                                </span>
                            )}
                        </TabsTrigger>

                        <TabsTrigger value="accepted" className={sharedTabClass}>
                            <span>My Jobs</span>

                            {activeTab === "queue" && myActiveJobsCount > 0 && (
                                <span
                                    className="
                                        ml-2
                                        inline-flex
                                        items-center
                                        justify-center
                                        min-w-[20px]
                                        h-5
                                        rounded-full
                                        bg-[#0b7d78]
                                        px-1.5
                                        text-[11px]
                                        font-bold
                                        text-white
                                    "
                                >
                                    {myActiveJobsCount}
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    {/* JOB ORDER QUEUE TAB */}
                    <TabsContent value="queue">

                        {/* TODAY QUEUE STATUS */}
                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">

                            {/* TOTAL */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("all")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-[#0b7d78] hover:text-white
                                    ${selectedStatus === "all"
                                        ? "bg-transparent text-[#0b7d78] border-[#0b7d78]"
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">
                                                Total Requests
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold">
                                                {statusCounts.total}
                                            </h2>

                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                                ${selectedStatus === "all" ? "border-[#0b7d78] bg-[#0b7d78]" : ""}
                                                group-hover:border-white`}
                                        >
                                            <ClipboardList
                                                className={`h-7 w-7
                                                    ${selectedStatus === "all" ? "text-white bg-[#0b7d78]" : "text-[#0b7d78]"}
                                                    group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Total job orders today
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* PENDING */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("pending")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-red-800  hover:text-white
                                    ${selectedStatus === "pending"
                                        ? "bg-transparent text-red-800 border-red-800 "
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium group-hover:text-white">
                                                Pending
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold group-hover:text-white">
                                                {statusCounts.pending}
                                            </h2>
                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                                ${selectedStatus === "pending" ? "border-red-800 bg-red-800" : ""}
                                                group-hover:border-white`}>
                                            <CircleAlert
                                                className={`h-7 w-7
                                                    ${selectedStatus === "pending" ? "text-white bg-red-800" : "text-red-800"}
                                                    group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Awaiting action
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* IN PROGRESS */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("in progress")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-[#0e718a] hover:text-white
                                    ${selectedStatus === "in progress"
                                        ? "bg-transparent text-[#0e718a] border-[#0e718a]"
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">
                                                In Progress
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold">
                                                {statusCounts.onProcess}
                                            </h2>
                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                                ${selectedStatus === "in progress" ? "border-[#0e718a] bg-[#0e718a]" : ""}
                                                group-hover:border-white`}>
                                            <RefreshCcw
                                                className={`h-7 w-7
                                                    ${selectedStatus === "in progress" ? "text-white bg-[#0e718a]" : "text-[#0e718a]"}
                                                    group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Currently processing
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* FOR REVIEW */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("for review")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-yellow-600 hover:text-white
                                    ${selectedStatus === "for review"
                                        ? "bg-transparent text-yellow-600 border-yellow-600"
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">
                                                For Review
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold">
                                                {statusCounts.forEvaluation}
                                            </h2>
                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                                ${selectedStatus === "for review" ? "border-yellow-600 bg-yellow-600" : ""}
                                                group-hover:border-white`}>
                                            <Search
                                                className={`h-7 w-7
                                                    ${selectedStatus === "for review" ? "text-white bg-yellow-600" : "text-yellow-600"}
                                                    group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Waiting requester's review
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* CANCELLED */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("others")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-muted-foreground hover:text-white
                                    ${selectedStatus === "others"
                                        ? "bg-transparent text-muted-foreground  border-muted-foreground "
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">
                                                Cancelled
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold">
                                                {statusCounts.others}
                                            </h2>
                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                    ${selectedStatus === "others" ? "border-muted-foreground  bg-muted-foreground " : ""}
                                    group-hover:border-white`}>
                                            <CircleX
                                                className={`h-7 w-7
                                        ${selectedStatus === "others" ? "text-white bg-muted-foreground " : "text-muted-foreground "}
                                        group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Cancelled requests
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* RESOLVED */}
                            <Card
                                onClick={() => {
                                    setSelectedStatus("resolved")
                                    setCurrentPage(1)
                                }}
                                className={`cursor-pointer group shadow-md rounded-2xl border transition-all duration-200
                                    hover:bg-[#2f855a] hover:text-white
                                    ${selectedStatus === "resolved"
                                        ? "bg-transparent text-[#2f855a] border-[#2f855a]"
                                        : "bg-transparent"}`}
                            >
                                <CardContent className="h-[110px] flex flex-col justify-between">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium">
                                                Resolved
                                            </p>

                                            <h2 className="mt-2 text-6xl font-bold">
                                                {statusCounts.accomplished}
                                            </h2>
                                        </div>

                                        <div className={`w-12 h-12 rounded-full border flex items-center justify-center
                                                ${selectedStatus === "resolved" ? "border-[#2f855a] bg-[#2f855a]" : ""}
                                                group-hover:border-white`}>
                                            <CircleCheck
                                                className={`h-7 w-7
                                                ${selectedStatus === "resolved" ? "text-white bg-[#2f855a]" : "text-[#2f855a]"}
                                                group-hover:text-white`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-muted-foreground group-hover:text-white">
                                            Completed requests
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>

                        </div>

                        <Card className="mt-5 bg-transparent">

                            <CardHeader />

                            <CardContent className="text-sm text-muted-foreground">

                                <div className="overflow-x-auto">

                                    {/* FILTERS */}
                                    <div className="flex justify-between items-center mb-3">

                                        <div className="flex items-center gap-2 text-black">

                                            <span>Show</span>

                                            <Select
                                                value={String(rowsPerPage)}
                                                onValueChange={(value) => {
                                                    setRowsPerPage(Number(value))
                                                    setCurrentPage(1)
                                                }}
                                            >

                                                <SelectTrigger className="w-[90px]">
                                                    <SelectValue />
                                                </SelectTrigger>

                                                <SelectContent>

                                                    <SelectItem
                                                        value="10"
                                                        className="hover:bg-[#8fb9bc] focus:bg-[#8fb9bc]"
                                                    >
                                                        10
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="25"
                                                        className="hover:bg-[#8fb9bc] focus:bg-[#8fb9bc]"
                                                    >
                                                        25
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="50"
                                                        className="hover:bg-[#8fb9bc] focus:bg-[#8fb9bc]"
                                                    >
                                                        50
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="100"
                                                        className="hover:bg-[#8fb9bc] focus:bg-[#8fb9bc]"
                                                    >
                                                        100
                                                    </SelectItem>

                                                </SelectContent>

                                            </Select>

                                            <span>entries</span>

                                        </div>

                                        {/* SEARCH */}
                                        <input
                                            type="text"
                                            placeholder="Search..."
                                            className="border rounded px-3 py-1 text-sm"
                                            value={search}
                                            onChange={(e) => {
                                                setSearch(e.target.value)
                                                setCurrentPage(1)
                                            }}
                                        />

                                    </div>

                                    {/* TABLE */}
                                    <div className="rounded-xl border overflow-hidden">
                                        <Table>
                                            <TableHeader className="bg-[#0b7d78]">
                                                <TableRow className="hover:bg-[#0b7d78]">
                                                    <TableHead className="text-center text-white font-bold">
                                                        TICKET NO.
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        NAME OF REQUESTER
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        {
                                                            isInProgress
                                                                ? "DATE & TIME PROCESSED"
                                                                : isForReview
                                                                    ? "DATE & TIME REVIEWED"
                                                                    : isResolved
                                                                        ? "DATE & TIME RESOLVED"
                                                                        : "DATE & TIME REQUESTED"
                                                        }
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        REQUEST TYPE
                                                    </TableHead>

                                                    {(selectedStatus === "all"
                                                        || isInProgress
                                                        || isForReview
                                                        || isResolved) && (
                                                            <TableHead className="text-white font-bold">
                                                                TECHNICAL PERSONNEL
                                                            </TableHead>
                                                        )}

                                                    {(isPending || selectedStatus === "all") && (
                                                        <TableHead className="text-white text-center font-bold">
                                                            PRIORITY
                                                        </TableHead>
                                                    )}

                                                    {selectedStatus === "all" && (
                                                        <TableHead className="text-white text-center font-bold">
                                                            STATUS
                                                        </TableHead>
                                                    )}

                                                    {isResolved && (
                                                        <TableHead className="text-white font-bold">
                                                            TIME DURATION
                                                        </TableHead>
                                                    )}

                                                    {showMessageColumn && (
                                                        <TableHead className="text-center text-white font-bold">
                                                            MESSAGES
                                                        </TableHead>
                                                    )}
                                                </TableRow>
                                            </TableHeader>

                                            <TableBody>

                                                {paginatedJobOrders.map((job) => (

                                                    <TableRow
                                                        key={job.id}
                                                        className="hover:bg-[rgba(0,113,107,0.08)] text-black"
                                                    >

                                                        <TableCell className="text-center">

                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setSelectedJob(job)
                                                                    setOpen(true)
                                                                }}
                                                                className="font-semibold text-[#0b7d78] hover:underline"
                                                            >
                                                                {job.jobOrderNo}
                                                            </button>

                                                        </TableCell>

                                                        <TableCell className="font-bold">
                                                            {job.fullName.toUpperCase()}
                                                        </TableCell>

                                                        <TableCell>
                                                            {formatDateTime(
                                                                isInProgress || isResolved
                                                                    ? job.updatedAt ?? ""
                                                                    : job.date
                                                            )}
                                                        </TableCell>

                                                        <TableCell>
                                                            {job.requestType.toUpperCase()}
                                                        </TableCell>

                                                        {(selectedStatus === "all"
                                                            || isInProgress
                                                            || isForReview
                                                            || isResolved) && (
                                                                <TableCell>
                                                                    {job.personnel.toUpperCase()}
                                                                </TableCell>
                                                            )}

                                                        {(isPending || selectedStatus === "all") && (
                                                            <TableCell className="text-center">
                                                                {getPriorityBadge(job.priority)}
                                                            </TableCell>
                                                        )}

                                                        {selectedStatus === "all" && (
                                                            <TableCell className="text-center">
                                                                {getStatusBadge(job.status)}
                                                            </TableCell>
                                                        )}

                                                        {isResolved && (
                                                            <TableCell>
                                                                {getTimeDuration(
                                                                    job.date,
                                                                    job.updatedAt
                                                                )}
                                                            </TableCell>
                                                        )}

                                                        {showMessageColumn && (
                                                            <TableCell className="text-center">
                                                                {showMessageColumn && (
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation()

                                                                            setSelectedCommentJob(job)
                                                                            setCommentsOpen(true)
                                                                        }}
                                                                        className="relative inline-flex items-center justify-center"
                                                                    >
                                                                        <MessageSquare
                                                                            className="h-5 w-5 text-[#0b7d78]"
                                                                        />

                                                                        {(job.unreadMessages ?? 0) > 0 && (
                                                                            <span
                                                                                className="
                                                                                    absolute
                                                                                    -top-2
                                                                                    -right-2
                                                                                    min-w-[18px]
                                                                                    h-[18px]
                                                                                    rounded-full
                                                                                    bg-[#0b7d78]
                                                                                    text-white
                                                                                    text-[10px]
                                                                                    font-bold
                                                                                    flex
                                                                                    items-center
                                                                                    justify-center
                                                                                    px-1
                                                                                "
                                                                            >
                                                                                {job.unreadMessages}
                                                                            </span>
                                                                        )}
                                                                    </button>
                                                                )}
                                                            </TableCell>
                                                        )}

                                                    </TableRow>

                                                ))}

                                            </TableBody>
                                        </Table>
                                    </div>

                                    {/* PAGINATION */}
                                    <div className="mt-4 flex items-center justify-between">
                                        <span className="text-sm text-black whitespace-nowrap">
                                            Showing {(currentPage - 1) * rowsPerPage + 1} to {Math.min(currentPage * rowsPerPage, filteredJobOrders.length)} of {filteredJobOrders.length} entries
                                        </span>

                                        <Pagination className="w-auto mx-0">
                                            <PaginationContent>

                                                <PaginationItem>
                                                    <PaginationPrevious
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault()

                                                            if (currentPage > 1) {
                                                                setCurrentPage(currentPage - 1)
                                                            }
                                                        }}
                                                    />
                                                </PaginationItem>

                                                {Array.from(
                                                    { length: totalPages },
                                                    (_, i) => i + 1
                                                ).map((page) => (

                                                    <PaginationItem key={page}>
                                                        <PaginationLink
                                                            href="#"
                                                            isActive={page === currentPage}
                                                            onClick={(e) => {
                                                                e.preventDefault()
                                                                setCurrentPage(page)
                                                            }}
                                                        >
                                                            {page}
                                                        </PaginationLink>
                                                    </PaginationItem>

                                                ))}

                                                <PaginationItem>
                                                    <PaginationNext
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault()

                                                            if (currentPage < totalPages) {
                                                                setCurrentPage(currentPage + 1)
                                                            }
                                                        }}
                                                    />
                                                </PaginationItem>

                                            </PaginationContent>
                                        </Pagination>
                                    </div>

                                </div>

                            </CardContent >

                        </Card >

                    </TabsContent>

                    {/* MY ACCEPTED JOBS TAB */}
                    <TabsContent value="accepted">

                        <Card className="mt-5 bg-transparent">

                            <CardHeader />

                            <CardContent className="text-sm text-muted-foreground">

                                <div className="overflow-x-auto">

                                    {/* FILTERS */}
                                    <div className="flex justify-between items-center mb-3">

                                        <div className="flex items-center gap-2 text-black">

                                            <span>Show</span>

                                            <Select
                                                value={String(rowsPerPage)}
                                                onValueChange={(value) => {
                                                    setRowsPerPage(Number(value))
                                                    setCurrentPage(1)
                                                }}
                                            >

                                                <SelectTrigger className="w-[90px]">
                                                    <SelectValue />
                                                </SelectTrigger>

                                                <SelectContent>

                                                    <SelectItem
                                                        value="10"
                                                        className="hover:bg-[rgba(14,113,138,0.35)] focus:bg-[rgba(14,113,138,0.35)]"
                                                    >
                                                        10
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="25"
                                                        className="hover:bg-[rgba(14,113,138,0.35)] focus:bg-[rgba(14,113,138,0.35)]"
                                                    >
                                                        25
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="50"
                                                        className="hover:bg-[rgba(14,113,138,0.35)] focus:bg-[rgba(14,113,138,0.35)]"
                                                    >
                                                        50
                                                    </SelectItem>

                                                    <SelectItem
                                                        value="100"
                                                        className="hover:bg-[rgba(14,113,138,0.35)] focus:bg-[rgba(14,113,138,0.35)]"
                                                    >
                                                        100
                                                    </SelectItem>

                                                </SelectContent>

                                            </Select>

                                            <span>entries</span>

                                        </div>

                                        {/* SEARCH */}
                                        <input
                                            type="text"
                                            placeholder="Search..."
                                            className="border rounded px-3 py-1 text-sm"
                                            value={search}
                                            onChange={(e) => {
                                                setSearch(e.target.value)
                                                setCurrentPage(1)
                                            }}
                                        />

                                    </div>

                                    {/* TABLE */}
                                    <div className="rounded-xl border overflow-hidden">

                                        <Table>

                                            <TableHeader className="bg-[#0b7d78]">

                                                <TableRow className="hover:bg-[#0b7d78]">

                                                    <TableHead className="text-center text-white font-bold">
                                                        TICKET NO.
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        NAME OF REQUESTER
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        DATE REQUESTED
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        REQUEST TYPE
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        STATUS
                                                    </TableHead>

                                                    <TableHead className="text-white font-bold">
                                                        TIME DURATION
                                                    </TableHead>

                                                    <TableHead className="text-center text-white font-bold">
                                                        MESSAGES
                                                    </TableHead>

                                                </TableRow>

                                            </TableHeader>

                                            <TableBody>

                                                {paginatedAcceptedJobs.length > 0 ? (

                                                    paginatedAcceptedJobs.map((job) => (

                                                        <TableRow
                                                            key={job.id}
                                                            className="hover:bg-[rgba(0,113,107,0.08)] text-black"
                                                        >

                                                            <TableCell className="p-3 text-center">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setSelectedJob(job)
                                                                        setOpen(true)
                                                                    }}
                                                                    className="font-semibold text-[#0b7d78] hover:underline"
                                                                >
                                                                    {job.jobOrderNo}
                                                                </button>
                                                            </TableCell>

                                                            <TableCell className="p-3 font-bold">
                                                                {job.fullName.toUpperCase()}
                                                            </TableCell>

                                                            <TableCell className="p-3">
                                                                {formatDateTime(job.date)}
                                                            </TableCell>

                                                            <TableCell className="p-3">
                                                                {job.requestType.toUpperCase()}
                                                            </TableCell>

                                                            <TableCell className="p-3">
                                                                {getDisplayStatus(job.status)}
                                                            </TableCell>

                                                            <TableCell className="p-3">
                                                                {job.status?.toLowerCase() === "resolved"
                                                                    ? getTimeDuration(
                                                                        job.date,
                                                                        job.updatedAt
                                                                    )
                                                                    : "-"
                                                                }
                                                            </TableCell>

                                                            <TableCell className="px-4 py-3 text-center">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation()

                                                                        setSelectedCommentJob(job)
                                                                        setCommentsOpen(true)
                                                                    }}
                                                                    className="relative inline-flex items-center justify-center"
                                                                >
                                                                    <MessageSquare
                                                                        className="h-5 w-5 text-[#0e718a]"
                                                                    />

                                                                    {(job.unreadMessages ?? 0) > 0 && (
                                                                        <span
                                                                            className="
                                                                                absolute
                                                                                -top-2
                                                                                -right-2
                                                                                min-w-[18px]
                                                                                h-[18px]
                                                                                rounded-full
                                                                                bg-red-500
                                                                                text-white
                                                                                text-[10px]
                                                                                font-bold
                                                                                flex
                                                                                items-center
                                                                                justify-center
                                                                                px-1
                                                                            "
                                                                        >
                                                                            {job.unreadMessages}
                                                                        </span>
                                                                    )}
                                                                </button>
                                                            </TableCell>

                                                        </TableRow>

                                                    ))

                                                ) : (

                                                    <TableRow>
                                                        <TableCell
                                                            colSpan={7}
                                                            className="p-8 text-center text-muted-foreground"
                                                        >
                                                            No accepted jobs yet.
                                                        </TableCell>
                                                    </TableRow>

                                                )}

                                            </TableBody>

                                        </Table>

                                    </div>

                                    {/* PAGINATION */}
                                    <div className="mt-4 flex items-center justify-between">

                                        <span className="text-sm text-black whitespace-nowrap">
                                            Showing {
                                                filteredAcceptedJobs.length === 0
                                                    ? 0
                                                    : (currentPage - 1) * rowsPerPage + 1
                                            } to {Math.min(
                                                currentPage * rowsPerPage,
                                                filteredAcceptedJobs.length
                                            )} of {filteredAcceptedJobs.length} entries
                                        </span>

                                        <Pagination className="w-auto mx-0">

                                            <PaginationContent>

                                                <PaginationItem>

                                                    <PaginationPrevious
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault()

                                                            if (currentPage > 1) {
                                                                setCurrentPage(currentPage - 1)
                                                            }
                                                        }}
                                                    />

                                                </PaginationItem>

                                                {Array.from(
                                                    { length: acceptedTotalPages },
                                                    (_, i) => i + 1
                                                ).map((page) => (

                                                    <PaginationItem key={page}>

                                                        <PaginationLink
                                                            href="#"
                                                            isActive={page === currentPage}
                                                            onClick={(e) => {
                                                                e.preventDefault()
                                                                setCurrentPage(page)
                                                            }}
                                                        >
                                                            {page}
                                                        </PaginationLink>

                                                    </PaginationItem>

                                                ))}

                                                <PaginationItem>

                                                    <PaginationNext
                                                        href="#"
                                                        onClick={(e) => {
                                                            e.preventDefault()

                                                            if (currentPage < acceptedTotalPages) {
                                                                setCurrentPage(currentPage + 1)
                                                            }
                                                        }}
                                                    />

                                                </PaginationItem>

                                            </PaginationContent>

                                        </Pagination>

                                    </div>

                                </div>

                            </CardContent>

                        </Card>

                    </TabsContent>

                </Tabs>


                <JobOrderDialog
                    open={open}
                    setOpen={setOpen}
                    selectedJob={selectedJob}
                    setSelectedJob={setSelectedJob}
                />

                <CommentsDialog
                    open={commentsOpen}
                    setOpen={setCommentsOpen}
                    selectedJob={selectedCommentJob}
                    setSelectedJob={setSelectedCommentJob}
                    viewOnly={isCommentViewOnly}
                />

            </div >

        </>

    )
}