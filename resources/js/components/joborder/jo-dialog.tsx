import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

import { ClipboardList, Ticket, CalendarDays, ArrowBigRightDash, Pen } from "lucide-react"
import { UserRound, Fingerprint, Building, Folder, Briefcase, Mars, Venus, Transgender } from "lucide-react"
import { ClipboardTypeIcon, FileText, Paperclip, ExternalLink, MessageSquare, Send, X } from "lucide-react"

import { CircleAlert, RefreshCcw, FileSearch, CircleX, CircleCheck } from "lucide-react"

import { useEffect, useState, useRef } from "react"
import { router, useForm, usePage } from "@inertiajs/react";

import ConfirmationDialog from "@/components/ui/confirmation-dialog";

interface JobOrder {
    id: string
    jobOrderNo: string
    requester: string
    date: string
    requestType: string
    personnel: string
    status: string
    remarks?: string | null

    acceptedByName?: string
    acceptedAt?: string

    bioId: string
    fullName: string
    age: string
    gender: string
    division: string
    section: string
    position: string

    photo?: string

    description?: string
    attachments?: string[]
    diagnosis?: string

    comments?: {
        id: number
        message: string
        sender_bioid: string
        sender_name: string
        created_at: string
        attachments?: string[]
    }[]
}

interface Props {
    open: boolean
    setOpen: (open: boolean) => void
    selectedJob: JobOrder | null
    setSelectedJob: (job: JobOrder | null) => void
}

export default function JobOrderDialog({
    open,
    setOpen,
    selectedJob,
    setSelectedJob,
}: Props) {

    const [photo, setPhoto] = useState<string | null>(null)

    const page = usePage();

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const commentForm = useForm({
        message: "",
        attachments: [] as File[],
    });

    const isClosed =
        ["resolved", "cancelled"].includes(
            selectedJob?.status?.toLowerCase().trim() || ""
        );

    const [showEndorseDialog, setShowEndorseDialog] = useState(false);

    const [imissPersonnel, setImissPersonnel] = useState<
        {
            bio_id: string;
            full_name: string;
            position: string;
        }[]
    >([]);

    const [remarks, setRemarks] = useState("")

    const currentUserName =
        (page.props.auth as any)?.user?.full_name ||
        (page.props.auth as any)?.user?.name;

    const isAssignedPersonnel =
        selectedJob?.acceptedByName === currentUserName;

    const [showFinishDialog, setShowFinishDialog] = useState(false);

    const sendForReview = () => {

        if (!selectedJob) return;

        router.post(
            `/joborder/${selectedJob.id}/for-review`,
            {},
            {
                preserveScroll: true,

                onSuccess: () => {

                    router.reload({
                        only: ["jobOrders"],

                        onSuccess: (page) => {

                            const jobs =
                                (page.props as any).jobOrders ?? [];

                            const updatedJob = jobs.find(
                                (j: any) =>
                                    String(j.id) === String(selectedJob.id)
                            );

                            if (updatedJob) {
                                setSelectedJob(updatedJob);
                            }
                        }
                    });

                }
            }
        );
    };

    useEffect(() => {

        if (selectedJob) {
            console.log("Attachments:", selectedJob.attachments);
        }

        if (selectedJob?.bioId) {

            fetch(`/joborder/photo/${selectedJob.bioId}`)
                .then(res => res.json())
                .then(data => {

                    console.log(data)

                    setPhoto(data.photo)
                })
                .catch((err) => {

                    console.log(err)

                    setPhoto(null)
                })
        }

    }, [selectedJob])

    useEffect(() => {

        const interval = setInterval(() => {

            router.reload({
                only: ["jobOrders"],
            });

        }, 10000);

        return () => clearInterval(interval);

    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [selectedJob?.comments]);

    const acceptJob = () => {

        if (!selectedJob) return;

        router.post(
            `/joborder/${selectedJob.id}/accept`,
            {},
            {
                preserveScroll: true,

                onSuccess: () => {

                    router.reload({
                        only: ["jobOrders"],

                        onSuccess: (page) => {

                            const jobs =
                                (page.props as any).jobOrders ?? [];

                            const updatedJob = jobs.find(
                                (j: any) =>
                                    String(j.id) === String(selectedJob.id)
                            );

                            if (updatedJob) {
                                setSelectedJob(updatedJob);
                            }
                        }
                    });

                }
            }
        );
    };

    useEffect(() => {

        if (!showEndorseDialog) return;

        fetch("/imiss-personnel")
            .then(res => res.json())
            .then(data => setImissPersonnel(data));

    }, [showEndorseDialog]);

    useEffect(() => {
        setRemarks(selectedJob?.remarks ?? "")
    }, [selectedJob])

    const renderStatus = (status: string) => {

        switch (status?.toLowerCase().trim()) {

            case "pending":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#fdecec] px-3 py-1 text-sm font-medium text-red-800">
                        <CircleAlert size={16} />
                        <span>Pending</span>
                    </div>
                )

            case "in progress":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#e6f4f3] px-3 py-1 text-sm font-medium text-[#0e718a]">
                        <RefreshCcw size={16} />
                        <span>In Progress</span>
                    </div>
                )

            case "for review":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#fff8e6] px-3 py-1 text-sm font-medium text-yellow-600">
                        <FileSearch size={16} />
                        <span>For Review</span>
                    </div>
                )

            case "resolved":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#eaf7ef] px-3 py-1 text-sm font-medium text-[#2f855a]">
                        <CircleCheck size={16} />
                        <span>Resolved</span>
                    </div>
                )

            case "for correction":
            case "for corrections":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#f8f5f1] px-3 py-1 text-sm font-medium text-muted-foreground">
                        <CircleX size={16} />
                        <span>For Correction</span>
                    </div>
                )

            case "cancelled":
                return (
                    <div className="flex items-center gap-2 rounded-full bg-[#f8f5f1] px-3 py-1 text-sm font-medium text-muted-foreground">
                        <CircleX size={16} />
                        <span>Cancelled</span>
                    </div>
                )

            default:
                return (
                    <div className="flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 text-sm font-medium text-slate-600">
                        <span>{status}</span>
                    </div>
                )
        }
    }

    const formatDateTime = (dateString: string) => {
        const date = new Date(dateString)

        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, "0")
        const day = String(date.getDate()).padStart(2, "0")

        let hours = date.getHours()
        const minutes = String(date.getMinutes()).padStart(2, "0")
        const seconds = String(date.getSeconds()).padStart(2, "0")

        const ampm = hours >= 12 ? "PM" : "AM"

        hours = hours % 12 || 12

        return `${year}-${month}-${day} ${String(hours).padStart(2, "0")}:${minutes}:${seconds} ${ampm}`
    }

    const attachments = selectedJob?.attachments ?? [];

    const getAttachmentUrl = (path: string) => path;

    const finishJob = () => {

        if (!selectedJob) return;

        router.post(
            `/joborder/${selectedJob.id}/finish`,
            {
                remarks,
            },
            {
                preserveScroll: true,

                onSuccess: () => {

                    router.reload({
                        only: ["jobOrders"],

                        onSuccess: (page) => {

                            const jobs =
                                (page.props as any).jobOrders ?? [];

                            const updatedJob = jobs.find(
                                (j: any) =>
                                    String(j.id) ===
                                    String(selectedJob.id)
                            );

                            if (updatedJob) {
                                setSelectedJob(updatedJob);
                            }
                        }
                    });

                }
            }
        );
    };

    return (

        <>

            <Dialog open={open} onOpenChange={setOpen}>

                <DialogContent className="w-[75vw] xl:max-w-4xl max-h-[90vh] p-0 flex flex-col overflow-hidden rounded-xl bg-[#f4f3f1] [&>button]:hidden"
                    onInteractOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => e.preventDefault()}
                >

                    {/* HEADER */}
                    <DialogHeader className="border-b bg-[#0b7d78] px-5 py-3">

                        <div className="flex items-center justify-between">

                            <DialogTitle className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">

                                <div className="flex h-9 w-9 items-center justify-center rounded-lg text-white">

                                    <ClipboardList size={30} />

                                </div>

                                JOB ORDER DETAILS

                            </DialogTitle>

                        </div>

                    </DialogHeader>

                    {selectedJob && (

                        <div className="flex-1 overflow-y-auto space-y-3 p-4">

                            {/* JOB ORDER SUMMARY CARD */}
                            <div className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">

                                <div className="flex items-center">

                                    {/* JOB ORDER NO */}
                                    <div className="flex items-center gap-2">

                                        <Ticket
                                            size={18}
                                            className="text-[#0b7d78]"
                                        />

                                        <span className="text-sm font-semibold text-slate-600">
                                            Job Order No:
                                        </span>

                                        <span className="text-sm font-bold text-slate-900">
                                            {selectedJob.jobOrderNo}
                                        </span>

                                    </div>

                                    {/* DATE REQUESTED */}
                                    <div className="ml-auto flex items-center gap-2">

                                        <CalendarDays
                                            size={18}
                                            className="text-[#0b7d78]"
                                        />

                                        <span className="text-sm font-semibold text-slate-600">
                                            Date Requested:
                                        </span>

                                        <span className="text-sm font-bold text-slate-900">
                                            {formatDateTime(selectedJob.date)}
                                        </span>

                                    </div>

                                </div>

                            </div>

                            {/* MAIN INFO CARD */}
                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                                <div className="flex items-center gap-5">

                                    {/* PHOTO */}
                                    <div className="flex-shrink-0">

                                        {/* REQUESTED BY */}
                                        <div className="ml-auto flex items-center gap-2">
                                            <UserRound
                                                size={18}
                                                className="text-[#0b7d78]"
                                            />

                                            <p className="text-sm font-semibold text-slate-600">
                                                Requested by:
                                            </p>
                                        </div>

                                        <div className="mt-3 h-[120px] w-[120px] overflow-hidden rounded-full border-2 border-[#0b7d78]">

                                            <img
                                                src={
                                                    photo ||
                                                    "https://placehold.co/400x500/e2e8f0/64748b?text=Photo"
                                                }
                                                alt="Requester"
                                                className="h-full w-full object-cover"
                                            />

                                        </div>

                                    </div>

                                    {/* DETAILS */}
                                    <div className="flex-1">

                                        {/* FULL NAME */}
                                        <h1 className=" text-lg font-bold uppercase leading-tight text-slate-900">
                                            {selectedJob.fullName}
                                        </h1>

                                        {/* INFO LIST */}
                                        <div>

                                            {/* BIOID | AGE | GENDER */}
                                            <div className="flex flex-wrap items-center gap-3 text-slate-700">

                                                <div className="flex items-center gap-2">

                                                    <Fingerprint
                                                        size={16}
                                                        className="text-[#0b7d78]"
                                                    />

                                                    <span className="text-sm font-semibold text-slate-600">
                                                        BioID:
                                                    </span>

                                                    <span className="text-sm">
                                                        {selectedJob.bioId}
                                                    </span>

                                                </div>

                                                {/*
                                                <span className="text-[#0b7d78]">|</span>

                                                <div className="flex items-center gap-1">

                                                    <CalendarDays
                                                        size={16}
                                                        className="text-[#0b7d78]"
                                                    />

                                                    <span className="text-sm font-semibold text-slate-600">
                                                        Age:
                                                    </span>

                                                    <span className="text-sm">
                                                        {selectedJob.age}
                                                    </span>

                                                </div>

                                                <span className="text-[#0b7d78]">|</span>

                                                <div className="flex items-center gap-1">

                                                    {renderGenderIcon(selectedJob.gender)}

                                                    <span className="text-sm font-semibold text-slate-600">
                                                        Gender:
                                                    </span>

                                                    <span className="text-sm">
                                                        {selectedJob.gender}
                                                    </span>

                                                </div>
                                                */}

                                            </div>

                                            {/* DIVISION */}
                                            <div className="flex items-center gap-2 text-slate-700">

                                                <Building
                                                    size={16}
                                                    className="text-[#0b7d78]"
                                                />

                                                <span className="text-sm font-semibold text-slate-600">
                                                    Division:
                                                </span>

                                                <span className="text-sm">
                                                    {selectedJob.division}
                                                </span>

                                            </div>

                                            {/* SECTION */}
                                            <div className="flex items-center gap-2 text-slate-700">

                                                <Folder
                                                    size={16}
                                                    className="text-[#0b7d78]"
                                                />

                                                <span className="text-sm font-semibold text-slate-600">
                                                    Section:
                                                </span>

                                                <span className="text-sm">
                                                    {selectedJob.section}
                                                </span>

                                            </div>

                                            {/* POSITION */}
                                            <div className="flex items-center gap-2 text-slate-700">

                                                <Briefcase
                                                    size={16}
                                                    className="text-[#0b7d78]"
                                                />

                                                <span className="text-sm font-semibold text-slate-600">
                                                    Position:
                                                </span>

                                                <span className="text-sm">
                                                    {selectedJob.position}
                                                </span>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>

                            {/* DESCRIPTION CARD */}
                            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                                {/* TOP DETAILS */}
                                <div className="flex flex-wrap items-center gap-6 border-b border-[#0b7d78] pb-3">

                                    {/* REQUEST TYPE */}
                                    <div className="flex items-center gap-2">

                                        <ClipboardTypeIcon
                                            size={16}
                                            className="text-[#0b7d78]"
                                        />

                                        <p className="text-sm font-bold text-slate-900">
                                            <span className="text-sm font-semibold text-slate-600">
                                                Request Type:
                                            </span>{" "}
                                            {selectedJob.requestType.toUpperCase()}
                                        </p>

                                    </div>

                                    {/* STATUS */}
                                    <div className="ml-auto">
                                        {renderStatus(selectedJob.status)}
                                    </div>

                                </div>

                                {/* DESCRIPTION */}
                                <div
                                    className={`mt-4 pb-3 ${attachments.length > 0
                                        ? "border-b border-[#0b7d78]"
                                        : ""
                                        }`}
                                >
                                    <div className="flex items-center gap-2 mb-2">
                                        <FileText size={18} className="text-[#0b7d78]" />
                                        <span className="text-sm font-semibold text-slate-600">
                                            Request Description:
                                        </span>
                                    </div>

                                    <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 whitespace-pre-wrap">
                                        {selectedJob.description}
                                    </p>
                                </div>

                                {/* ATTACHMENTS */}
                                {attachments.length > 0 && (
                                    <div className="pt-4">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Paperclip size={18} className="text-[#0b7d78]" />
                                            <span className="text-sm font-semibold text-slate-600">
                                                Request Attachments:
                                            </span>
                                        </div>

                                        {attachments.length > 0 ? (
                                            <div className="mt-3 flex flex-col gap-2">
                                                {attachments.map((path: string, index: number) => (
                                                    <a
                                                        key={index}
                                                        href={getAttachmentUrl(path)}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex items-center gap-2 p-3 border rounded-xl hover:bg-slate-100 transition-colors"
                                                    >
                                                        <ExternalLink className="h-4 w-4 text-[#0b7d78]" />
                                                        <span className="text-sm truncate">
                                                            {path.split('/').pop()}
                                                        </span>
                                                    </a>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                                                No attachments available.
                                            </div>
                                        )}
                                    </div>

                                )}

                            </div>

                            {/* REMARKS */}
                            {["in progress",
                                "for review",
                                "resolved"].includes(
                                    selectedJob?.status?.toLowerCase().trim() || ""
                                ) && (
                                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                                        <div className="flex items-center gap-2 mb-2">
                                            <Pen size={18} className="text-[#0b7d78]" />
                                            <span className="text-sm font-semibold text-slate-600">
                                                Technical Personnel Remarks:
                                            </span>
                                        </div>

                                        <textarea
                                            value={remarks}
                                            readOnly={
                                                !isAssignedPersonnel ||
                                                selectedJob?.status?.toLowerCase() === "resolved"
                                            }
                                            onChange={(e) => setRemarks(e.target.value)}
                                            rows={4}
                                            className={`
                                                w-full rounded-md border p-3
                                                ${!isAssignedPersonnel || selectedJob?.status?.toLowerCase() === "resolved"
                                                    ? "bg-slate-100 cursor-default"
                                                    : ""
                                                }
                                            `}
                                        />

                                    </div>
                                )}

                            {/* FOOTER */}
                            <div className="border-t border-[#0b7d78] mt-5 pt-3 flex items-center justify-between">

                                {/* LEFT */}
                                <button
                                    className="pm-btn secondary"
                                    onClick={() => setOpen(false)}
                                >
                                    Close
                                </button>

                                {/* RIGHT */}
                                <div className="flex items-center gap-3">

                                    {selectedJob.status?.toLowerCase() === "pending" ? (

                                        <button
                                            className="pm-btn primary flex items-center gap-2"
                                            onClick={acceptJob}
                                        >
                                            <CircleCheck className="w-4 h-4" />
                                            Accept Job
                                        </button>

                                    ) : (

                                        isAssignedPersonnel &&
                                        !isClosed && (
                                            <>

                                                <button
                                                    className="pm-btn secondary flex items-center gap-2"
                                                    onClick={() => setShowEndorseDialog(true)}
                                                >
                                                    <ArrowBigRightDash className="w-4 h-4" />
                                                    Endorse
                                                </button>

                                                {selectedJob.status?.toLowerCase().trim() !== "for review" && (
                                                    <button
                                                        className="pm-btn secondary flex items-center gap-2"
                                                        onClick={sendForReview}
                                                    >
                                                        <FileSearch className="w-4 h-4" />
                                                        For Review
                                                    </button>
                                                )}

                                                <button
                                                    className="pm-btn primary flex items-center gap-2"
                                                    onClick={() => setShowFinishDialog(true)}
                                                >
                                                    <CircleCheck className="w-4 h-4" />
                                                    Finish Job
                                                </button>

                                            </>
                                        )

                                    )}

                                </div>

                            </div>

                        </div>

                    )}

                </DialogContent>

            </Dialog >

            <Dialog
                open={showEndorseDialog}
                onOpenChange={setShowEndorseDialog}
            >
                <DialogContent className="sm:max-w-lg">

                    <DialogHeader>
                        <DialogTitle>
                            Select IMISS Personnel
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-2 max-h-[400px] overflow-y-auto">

                        {imissPersonnel.map(person => (

                            <div
                                key={person.bio_id}
                                className="flex items-center justify-between rounded-xl border p-3 hover:bg-slate-50"
                            >
                                <div>
                                    <div className="font-semibold">
                                        {person.full_name}
                                    </div>

                                    <div className="text-sm text-slate-500">
                                        {person.position}
                                    </div>
                                </div>

                                <Button
                                    size="sm"
                                    className="bg-[#0e718a] hover:bg-[#0c5f70] text-white"
                                    onClick={() => {
                                        console.log(person.bio_id);
                                    }}
                                >
                                    Select
                                </Button>

                            </div>

                        ))}

                    </div>

                </DialogContent>
            </Dialog>

            <ConfirmationDialog
                open={showFinishDialog}
                onOpenChange={setShowFinishDialog}
                title="Are you sure you want to finish this job order?"
                description="This action will send the job order for review."
                confirmLabel="Finish Job"
                cancelLabel="Cancel"
                onConfirm={() => {
                    if (!remarks.trim()) {
                        alert("Please enter remarks before finishing the job.");
                        return;
                    }

                    setShowFinishDialog(false);
                    finishJob();
                }}
            />

        </>
    )
}

const renderGenderIcon = (gender: string) => {

    switch (gender?.toLowerCase()) {

        case "male":
            return <Mars size={16} className="text-[#0b7d78]" />

        case "female":
            return <Venus size={16} className="text-[#0b7d78]" />

        case "transgender":
            return <Transgender size={16} className="text-[#0b7d78]" />

        default:
            return null
    }
}