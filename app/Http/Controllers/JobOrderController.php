<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Inertia\Inertia;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\ImissTicket;
use App\Models\ImissTicketComment;
use Carbon\Carbon;

class JobOrderController extends Controller
{
    public function index()
    {
        // Get tickets from one_sys database
        $tickets = ImissTicket::with('comments')
            ->orderBy('created_at', 'desc')
            ->get();

        // Get employees from HRIS database
        $employees = DB::connection('hris')
            ->table('dbo.tblEmployee')
            ->select(
                'bioID',
                'FirstName',
                'Middle',
                'LastName',
                'NameExt',
                'Birthdate',
                'Gender',
                'sectionID',
                'posID'
            )
            ->get()
            ->keyBy('bioID');

        $sections = DB::connection('hris')
            ->table('dbo.tblSection')
            ->select(
                'sectionID',
                'sectionName',
                'division'
            )
            ->get()
            ->keyBy('sectionID');

        $positions = DB::connection('hris')
            ->table('dbo.tblPosition')
            ->select(
                'posID',
                'posName'
            )
            ->get()
            ->keyBy('posID');

        // Merge ticket and employee information
        $jobOrders = $tickets->map(function ($ticket) use (
            $employees,
            $sections,
            $positions
        ) {

            $employee = $employees[$ticket->bio_id] ?? null;

            $section = $employee
                ? ($sections[$employee->sectionID] ?? null)
                : null;

            $position = $employee
                ? ($positions[$employee->posID] ?? null)
                : null;

            $divisionName = match ((int) ($section->division ?? 0)) {

                1 => 'Office of the Medical Center Chief Division',
                2 => 'Medical Service Division',
                3 => 'Nursing Service Division',
                4 => 'Hospital Operations and Patient Support Service Division',
                5 => 'Finance Service Division',
                6 => 'Allied Health Professional Service Division',

                default => '',
            };

            // REQUESTER'S NAME
            $fullName = '';

            if ($employee) {

                $middleInitial = '';

                if (!empty($employee->Middle)) {
                    $middleInitial = strtoupper(substr(trim($employee->Middle), 0, 1)) . '.';
                }

                $fullName = trim(
                    ($employee->FirstName ?? '') . ' ' .
                        ($middleInitial ? $middleInitial . ' ' : '') .
                        ($employee->LastName ?? '') .
                        ($employee->NameExt ? ' ' . $employee->NameExt : '')
                );
            }

            // AGE
            $age = null;

            if ($employee && $employee->Birthdate) {

                $birthDate = new \DateTime($employee->Birthdate);

                $today = new \DateTime();

                $age = $birthDate->diff($today)->y;
            }

            // Update this block (around line 72 of your PHP snippet)
            $status = match (strtolower(trim($ticket->status ?? ''))) {

                'ticket submitted' => 'Pending',

                // Group both 'for review' and 'accomplished' into 'For Review'
                'for review', 'accomplished' => 'For Review',

                'in progress' => 'In Progress',

                'resolved' => 'Resolved',

                default => $ticket->status ?? '',
            };

            $attachments = $this->normalizeAttachments($ticket->attachments);

            $this->syncAttachments($attachments);

            $currentBioId = Auth::user()->bio_id ?? Auth::id();

            $unreadMessages = collect($ticket->comments)
                ->where('sender_bioid', '!=', $currentBioId)
                ->whereNull('read_at')
                ->count();

            return [

                'id' => $ticket->id,

                // Ticket No.
                'jobOrderNo' => $ticket->ticket_number ?? '',

                'requester' => $ticket->bio_id ?? '',

                'bioId' => $ticket->bio_id ?? '',

                // Name of Requester
                'fullName' => $fullName,

                'age' => $age,

                'gender' => $employee->Gender ?? '',

                'division' => $divisionName,

                'section' => $section->sectionName ?? '',

                'position' => $position->posName ?? '',

                'description' => $ticket->description ?? '',

                'attachments' => collect($attachments)
                    ->map(function ($path) {

                        return asset(
                            'imiss_attachments/' .
                                basename($path)
                        );
                    })
                    ->values()
                    ->all(),

                'comments' => collect($ticket->comments)->map(function ($comment) {

                    $commentAttachments = $comment->attachments ?? [];

                    $this->syncCommentAttachments(
                        is_array($commentAttachments)
                            ? $commentAttachments
                            : []
                    );

                    return [
                        'id' => $comment->id,
                        'message' => $comment->message,
                        'sender_bioid' => $comment->sender_bioid,
                        'sender_name' => $comment->sender_name,
                        'created_at' => $comment->created_at,
                        'read_at' => $comment->read_at,
                        'attachments' => collect($commentAttachments)
                            ->map(function ($path) {

                                return asset(
                                    'imiss_comment_attachments/' .
                                        basename($path)
                                );
                            })
                            ->values()
                            ->all(),
                    ];
                })->values()->all(),

                'unreadMessages' => $unreadMessages,

                // Date Requested
                'date' => $ticket->created_at
                    ? date('c', strtotime($ticket->created_at))
                    : null,

                'updatedAt' => $ticket->updated_at,

                'dateStart' => null,

                'dateFinish' => null,

                'dateReceivedUser' => null,

                // Request Type
                'requestType' => $ticket->request_type ?? '',

                // Priority
                'priority' => $ticket->priority ?? '',

                // Personnel
                'personnel' => $ticket->accepted_by_name ?? '',

                // Status
                'status' => $status,

                'remarks' => $ticket->remarks ?? '',

                'acceptedByName' => $ticket->accepted_by_name,
                'acceptedAt' => $ticket->accepted_at,
            ];
        });

        return Inertia::render('joborder/index', [
            'jobOrders' => $jobOrders
        ]);
    }

    public function getPhoto($bioId)
    {
        $employee = DB::connection('ihomp')
            ->table('BGH_HRMv2.dbo.tblEmployee')
            ->where('bioID', $bioId)
            ->select('photo')
            ->first();

        if (!$employee || !$employee->photo) {

            return response()->json([
                'photo' => null
            ]);
        }

        $photo = base64_encode($employee->photo);

        return response()->json([
            'photo' => 'data:image/jpeg;base64,' . $photo
        ]);
    }

    private function normalizeAttachments($attachments): array
    {
        if (!$attachments) {
            return [];
        }

        // If already array (future-proof / Eloquent cast)
        if (is_array($attachments)) {
            return $attachments;
        }

        // If JSON string (current DB format like IMISS)
        if (is_string($attachments)) {
            $decoded = json_decode($attachments, true);

            return is_array($decoded) ? $decoded : [];
        }

        return [];
    }

    private function syncAttachments(array $attachments): void
    {
        // Source folder from IMISS project
        $sourceFolder = '\\\\192.168.42.70\\BataanGHMC-1sys\\storage\\app\\public\\imiss_attachments';

        // Destination folder of CMS+
        $destinationFolder = public_path('imiss_attachments');

        // Create destination folder if it doesn't exist
        if (!File::exists($destinationFolder)) {
            File::makeDirectory($destinationFolder, 0755, true);
        }

        foreach ($attachments as $path) {

            $filename = basename($path);

            $source = $sourceFolder . DIRECTORY_SEPARATOR . $filename;
            $destination = $destinationFolder . DIRECTORY_SEPARATOR . $filename;

            // Copy only if source exists and destination does not
            if (
                File::exists($source)
                && !File::exists($destination)
            ) {
                File::copy($source, $destination);
            }
        }
    }

    private function syncCommentAttachments(array $attachments): void
    {
        $sourceFolder =
            '\\\\192.168.42.70\\BataanGHMC-1sys\\storage\\app\\public\\imiss_comment_attachments';

        $destinationFolder =
            public_path('imiss_comment_attachments');

        if (!File::exists($destinationFolder)) {
            File::makeDirectory($destinationFolder, 0755, true);
        }

        foreach ($attachments as $path) {

            $filename = basename($path);

            $source =
                $sourceFolder . DIRECTORY_SEPARATOR . $filename;

            $destination =
                $destinationFolder . DIRECTORY_SEPARATOR . $filename;

            if (
                File::exists($source)
                && !File::exists($destination)
            ) {
                File::copy($source, $destination);
            }
        }
    }

    public function getAttachments()
    {
        return response()->json([
            'updated' => now()
        ]);
    }

    public function storeComment(Request $request, $id)
    {
        $ticket = DB::connection('one_sys')
            ->table('dbo.imiss_tickets')
            ->where('id', $id)
            ->first();

        if (!$ticket) {
            abort(404);
        }
        $validated = $request->validate([
            'message' => 'nullable|string',
            'attachments' => 'nullable|array',
            'attachments.*' => 'nullable|file|mimes:jpeg,png,jpg,pdf|max:10240',
        ]);

        if (
            empty($validated['message']) &&
            !$request->hasFile('attachments')
        ) {
            return redirect()->back();
        }

        $attachmentPaths = [];

        if ($request->hasFile('attachments')) {

            foreach ($request->file('attachments') as $file) {

                if ($file->isValid()) {

                    $name = $file->hashName();

                    $name = $file->hashName();

                    $oneSysFolder =
                        '\\\\192.168.42.70\\BataanGHMC-1sys\\storage\\app\\public\\imiss_comment_attachments';

                    if (!File::exists($oneSysFolder)) {
                        File::makeDirectory($oneSysFolder, 0755, true);
                    }

                    $file->move($oneSysFolder, $name);

                    $attachmentPaths[] =
                        'imiss_comment_attachments/' . $name;
                }
            }
        }

        $user = Auth::user();

        $bioId =
            $user->bio_id ??
            Auth::id();

        $name =
            $user->name ??
            (
                $user->firstname .
                ' ' .
                $user->lastname
            );

        ImissTicketComment::create([

            'ticket_id' => $ticket->id,

            'sender_bioid' => $bioId,

            'sender_name' => $name,

            'message' => $validated['message'] ?? '',

            'attachments' =>
            count($attachmentPaths)
                ? $attachmentPaths
                : null,
        ]);

        return back();
    }

    public function accept(Request $request, $ticketId)
    {
        $ticket = ImissTicket::findOrFail($ticketId);

        $ticket->update([
            'status' => 'In Progress',
            'accepted_by_name' => Auth::user()->name,
            'accepted_at' => Carbon::now(),
        ]);

        return back();
    }

    public function getImissPersonnel()
    {
        $employees = DB::connection('hris')
            ->table('dbo.tblEmployee as e')
            ->join(
                'dbo.tblSection as s',
                'e.sectionID',
                '=',
                's.sectionID'
            )
            ->leftJoin(
                'dbo.tblPosition as p',
                'e.posID',
                '=',
                'p.posID'
            )
            ->where(
                's.sectionName',
                'Integrated Management Information System Section'
            )
            ->where('e.isActive', 1)
            ->select(
                'e.bioID',
                'e.FirstName',
                'e.Middle',
                'e.LastName',
                'e.NameExt',
                'p.posName'
            )
            ->get()
            ->map(function ($employee) {

                $middleInitial = '';

                if (!empty($employee->Middle)) {
                    $middleInitial =
                        strtoupper(substr(trim($employee->Middle), 0, 1)) . '.';
                }

                return [
                    'bio_id' => $employee->bioID,

                    'full_name' => trim(
                        ($employee->FirstName ?? '') . ' ' .
                            ($middleInitial ? $middleInitial . ' ' : '') .
                            ($employee->LastName ?? '') .
                            ($employee->NameExt ? ' ' . $employee->NameExt : '')
                    ),

                    'position' => $employee->posName ?? '',
                ];
            })
            ->values();

        return response()->json($employees);
    }

    public function forReview($ticketId)
    {
        DB::connection('one_sys')
            ->table('imiss_tickets')
            ->where('id', $ticketId)
            ->update([
                'status' => 'For Review',
                'updated_at' => now(),
            ]);

        return back();
    }

    public function saveRemarks(Request $request, $ticketId)
    {
        $request->validate([
            'remarks' => 'nullable|string',
        ]);

        ImissTicket::where('id', $ticketId)
            ->update([
                'remarks' => $request->remarks,
                'updated_at' => now(),
            ]);

        return back();
    }

    public function finishJob(Request $request, $ticketId)
    {
        $request->validate([
            'remarks' => 'required|string',
        ]);

        ImissTicket::where('id', $ticketId)
            ->update([
                'status' => 'Accomplished',
                'remarks' => $request->remarks,
                'updated_at' => now(),
            ]);

        return back();
    }

    public function markCommentsRead($ticketId)
    {
        $currentBioId = Auth::user()->bio_id ?? Auth::id();

        ImissTicketComment::where('ticket_id', $ticketId)
            ->where('sender_bioid', '!=', $currentBioId)
            ->whereNull('read_at')
            ->update([
                'read_at' => now(),
            ]);

        return back();
    }
}
