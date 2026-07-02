export interface Comment {
    id: number;
    message: string;
    sender_bioid: string;
    sender_name: string;
    created_at: string;
    attachments?: string[];
}

export interface JobOrder {
    id: string;
    jobOrderNo: string;
    requester: string;
    date: string;
    updatedAt?: string;
    dateStart?: string;
    dateFinish?: string;
    dateReceivedUser?: string;
    requestType: string;
    priority?: string
    personnel: string;
    status: string;
    unreadMessages?: number;

    acceptedByName?: string;
    acceptedAt?: string;
    acceptedBy?: string | number

    bioId: string;
    fullName: string;
    age: string;
    gender: string;
    division: string;
    section: string;
    position: string;

    photo?: string;

    description?: string;
    diagnosis?: string;

    comments?: Comment[];
}