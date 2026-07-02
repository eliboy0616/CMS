import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { Ticket, CalendarDays } from "lucide-react"
import { Fingerprint, Building, Folder, Briefcase, Mars, Venus, Transgender } from "lucide-react"
import { Paperclip, MessageSquare, Send, X } from "lucide-react"

import { useEffect, useState, useRef } from "react"
import { router, useForm, usePage } from "@inertiajs/react";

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
    viewOnly?: boolean;
}

export default function JobOrderDialog({
    open,
    setOpen,
    selectedJob,
    setSelectedJob,
    viewOnly = false,
}: Props) {

    const [photo, setPhoto] = useState<string | null>(null)

    const page = usePage();

    const currentUserId =
        (page.props.auth as any)?.user?.bio_id ||
        (page.props.auth as any)?.user?.id;

    const currentUserName =
        (page.props.auth as any)?.user?.full_name ||
        (page.props.auth as any)?.user?.name;

    const isAssignedPersonnel =
        selectedJob?.personnel?.trim().toLowerCase() ===
        currentUserName?.trim().toLowerCase();

    const isResolved =
        selectedJob?.status?.toLowerCase().trim() === "resolved";

    const commentViewOnly =
        viewOnly ||                     
        !isAssignedPersonnel ||         
        isResolved;                     

    const messagesEndRef = useRef<HTMLDivElement>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    const commentForm = useForm({
        message: "",
        attachments: [] as File[],
    });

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

    useEffect(() => {
        if (!open || !selectedJob) return;

        router.post(
            `/joborder/${selectedJob.id}/mark-read`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    router.reload({ only: ["jobOrders"] });
                },
            }
        );
    }, [open, selectedJob]);

    const submitComment = () => {

        if (
            !selectedJob ||
            (
                !commentForm.data.message.trim() &&
                commentForm.data.attachments.length === 0
            )
        ) return;

        commentForm.post(
            `/joborder/${selectedJob.id}/comments`,
            {
                preserveScroll: true,
                forceFormData: true,

                onSuccess: () => {

                    commentForm.reset();

                    if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                    }

                    router.reload({
                        only: ["jobOrders"],
                        onSuccess: (page) => {

                            const jobs =
                                (page.props as any).jobOrders ?? [];

                            const updatedJob =
                                jobs.find(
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

    const formatChatTime = (dateString: string) => {

        return new Date(dateString).toLocaleString(
            "en-PH",
            {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit"
            }
        );

    };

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

    return (

        <>

            <Dialog open={open} onOpenChange={setOpen}>

                <DialogContent className="w-[75vw] xl:max-w-4xl max-h-[90vh] p-0 flex flex-col overflow-hidden rounded-xl bg-[#f4f3f1] [&>button]:hidden">

                    {/* HEADER */}
                    <DialogHeader className="border-b bg-[#0b7d78] px-5 py-3">

                        <div className="flex items-center justify-between">

                            <DialogTitle className="flex items-center gap-2 text-xl font-bold tracking-tight text-white">

                                <div className="flex h-9 w-9 items-center justify-center rounded-lg text-white">

                                    <MessageSquare size={30} />

                                </div>

                                COMMENTS & UPDATES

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


                                    {/* REQUESTED BY */}
                                    <div className="h-[120px] w-[120px] overflow-hidden rounded-full border-2 border-[#0b7d78]">

                                        <img
                                            src={
                                                photo ||
                                                "https://placehold.co/400x500/e2e8f0/64748b?text=Photo"
                                            }
                                            alt="Requester"
                                            className="h-full w-full object-cover"
                                        />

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

                            {/* CHAT SECTION */}
                            {selectedJob && (
                                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                                    {/* MESSAGES */}
                                    <div className="max-h-[450px] overflow-y-auto p-4 space-y-4">

                                        {selectedJob?.comments?.length ? (

                                            selectedJob.comments.map(comment => {

                                                const isMine =
                                                    String(comment.sender_bioid) ===
                                                    String(currentUserId);

                                                return (

                                                    <div
                                                        key={comment.id}
                                                        className={`flex gap-3 ${isMine ? "justify-end" : "justify-start"
                                                            }`}
                                                    >

                                                        {!isMine && (
                                                            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center font-bold">
                                                                {comment.sender_name.charAt(0)}
                                                            </div>
                                                        )}

                                                        <div
                                                            className={`max-w-[75%] ${isMine ? "items-end" : "items-start"
                                                                } flex flex-col`}
                                                        >

                                                            <div
                                                                className={`text-xs mb-1 font-semibold ${isMine ? "text-right" : ""
                                                                    }`}
                                                            >
                                                                {comment.sender_name}
                                                            </div>

                                                            <div
                                                                className={`rounded-3xl px-4 py-3 shadow-sm ${isMine
                                                                    ? "bg-[#0b7d78] text-white"
                                                                    : "bg-slate-100"
                                                                    }`}
                                                            >

                                                                {comment.message && (
                                                                    <div className="whitespace-pre-wrap text-sm">
                                                                        {comment.message}
                                                                    </div>
                                                                )}

                                                                {(comment.attachments?.length ?? 0) > 0 && (
                                                                    <div className="mt-3 grid gap-2">
                                                                        {(comment.attachments ?? []).map(
                                                                            (file, index) =>
                                                                                /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
                                                                                    ? (
                                                                                        <img
                                                                                            key={index}
                                                                                            src={file}
                                                                                            className="rounded-xl max-w-[250px] cursor-pointer hover:opacity-90 transition"
                                                                                            onClick={() =>
                                                                                                window.open(file, "_blank")
                                                                                            }
                                                                                        />
                                                                                    )
                                                                                    : (
                                                                                        <a
                                                                                            key={index}
                                                                                            href={file}
                                                                                            target="_blank"
                                                                                            className="underline text-xs"
                                                                                        >
                                                                                            {file.split("/").pop()}
                                                                                        </a>
                                                                                    )
                                                                        )}
                                                                    </div>
                                                                )}

                                                            </div>

                                                            <div className="mt-1 text-[11px] text-slate-500">
                                                                {formatChatTime(comment.created_at)}
                                                            </div>

                                                        </div>

                                                        {isMine && (
                                                            <div className="h-10 w-10 rounded-full bg-[#0b7d78] text-white flex items-center justify-center font-bold">
                                                                {comment.sender_name.charAt(0)}
                                                            </div>
                                                        )}

                                                    </div>

                                                );

                                            })

                                        ) : (

                                            <div className="flex flex-col items-center justify-center py-16 text-center">

                                                <MessageSquare
                                                    size={48}
                                                    className="mb-3 text-slate-300"
                                                />

                                                <h3 className="text-sm font-semibold text-slate-600">
                                                    No comments or updates available
                                                </h3>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    Conversation messages will appear here.
                                                </p>

                                            </div>

                                        )}

                                        <div ref={messagesEndRef} />

                                    </div>

                                    {/* ATTACHMENT PREVIEW */}
                                    {commentForm.data.attachments.length > 0 && (
                                        <div className="mb-3 flex flex-wrap gap-2">
                                            {commentForm.data.attachments.map((file, idx) => (
                                                <div
                                                    key={idx}
                                                    className="flex items-center gap-2 rounded-full border bg-slate-50 px-3 py-1 text-sm"
                                                >
                                                    <span className="max-w-[180px] truncate">
                                                        {file.name}
                                                    </span>

                                                    <button
                                                        onClick={() => {
                                                            const newAttachments = [
                                                                ...commentForm.data.attachments,
                                                            ];

                                                            newAttachments.splice(idx, 1);

                                                            commentForm.setData(
                                                                "attachments",
                                                                newAttachments
                                                            );
                                                        }}
                                                        className="text-slate-500 hover:text-red-500 transition-colors"
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* INPUT */}
                                    <div className="mt-3">

                                        <div className="flex items-center gap-2">

                                            <Input
                                                placeholder={
                                                    commentViewOnly
                                                        ? (
                                                            isAssignedPersonnel && isResolved
                                                                ? "This conversation is view-only."
                                                                : "View only. Only the assigned technical personnel can send messages and attachments."
                                                        )
                                                        : "Type a message..."
                                                }
                                                value={commentForm.data.message}
                                                className="rounded-full"
                                                readOnly={commentViewOnly}
                                                disabled={commentViewOnly}
                                                onChange={(e) =>
                                                    commentForm.setData("message", e.target.value)
                                                }
                                                onKeyDown={(e) => {

                                                    if (
                                                        !commentViewOnly &&
                                                        e.key === "Enter" &&
                                                        (
                                                            commentForm.data.message.trim() ||
                                                            commentForm.data.attachments.length > 0
                                                        ) &&
                                                        !commentForm.processing
                                                    ) {
                                                        submitComment();
                                                    }

                                                }}
                                            />

                                            {/* Attachment button */}
                                            {!commentViewOnly && (
                                                <div className="relative shrink-0">

                                                    <input
                                                        type="file"
                                                        multiple
                                                        accept=".jpg,.jpeg,.png,.pdf"
                                                        ref={fileInputRef}
                                                        className="absolute inset-0 opacity-0 cursor-pointer w-full"
                                                        onChange={(e) => {

                                                            if (e.target.files) {

                                                                commentForm.setData(
                                                                    "attachments",
                                                                    [
                                                                        ...commentForm.data.attachments,
                                                                        ...Array.from(e.target.files),
                                                                    ]
                                                                );

                                                            }

                                                            e.target.value = "";

                                                        }}
                                                    />

                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        className="
                                                            rounded-full
                                                            h-12 w-12
                                                            pm-btn secondary
                                                            shadow-sm
                                                        "
                                                    >
                                                        <Paperclip className="h-5 w-5" />
                                                    </Button>

                                                </div>
                                            )}

                                            {/* Send button */}
                                            {!commentViewOnly && (
                                                <Button
                                                    size="icon"
                                                    disabled={
                                                        commentForm.processing ||
                                                        (
                                                            !commentForm.data.message.trim() &&
                                                            commentForm.data.attachments.length === 0
                                                        )
                                                    }
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        submitComment();
                                                    }}
                                                    className="
                                                        rounded-full
                                                        pm-btn primary
                                                        h-12 w-12
                                                        shadow-sm
                                                        bg-[#0b7d78]
                                                        hover:bg-[#0b7d78]
                                                        text-white
                                                        disabled:bg-[#0b7d78]
                                                        disabled:text-white
                                                        disabled:opacity-50
                                                    "
                                                >
                                                    {commentForm.processing ? (
                                                        <div className="h-5 w-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                                    ) : (
                                                        <Send className="h-5 w-5" />
                                                    )}
                                                </Button>
                                            )}
                                        </div>

                                    </div>
                                </div>
                            )}

                        </div>

                    )}

                </DialogContent>

            </Dialog >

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