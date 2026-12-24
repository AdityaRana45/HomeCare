<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class HomeCareNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $heading;
    public string $recipientName;
    public array $lines;
    public ?string $ctaLabel;
    public ?string $ctaUrl;

    public function __construct(
        string $subjectText,
        string $heading,
        string $recipientName,
        array $lines,
        ?string $ctaLabel = null,
        ?string $ctaUrl = null
    ) {
        $this->subject($subjectText);
        $this->heading = $heading;
        $this->recipientName = $recipientName;
        $this->lines = $lines;
        $this->ctaLabel = $ctaLabel;
        $this->ctaUrl = $ctaUrl;
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subject,
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.homecare-notification',
        );
    }
}
