<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ImissTicketComment extends Model
{
    protected $connection = 'one_sys';

    protected $table = 'imiss_ticket_comments';

    protected $fillable = [
        'ticket_id',
        'sender_bioid',
        'sender_name',
        'message',
        'attachments',
    ];

    protected $casts = [
        'attachments' => 'array',
    ];
}