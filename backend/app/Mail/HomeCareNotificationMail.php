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
    public ?string $otpCode;
    public ?string $replyHighlight;
    public ?string $originalQuote;

    public function __construct(
        string $subjectText,
        string $heading,
        string $recipientName,
        array $lines,
        ?string $ctaLabel = null,
        ?string $ctaUrl = null,
        ?string $otpCode = null,
        ?string $replyHighlight = null,
        ?string $originalQuote = null
    ) {
        $this->subject($subjectText);
        $this->heading = $heading;
        $this->recipientName = $recipientName;
        $this->lines = $lines;
        $this->ctaLabel = $ctaLabel;
        $this->ctaUrl = $ctaUrl;
        $this->otpCode = $otpCode;
        $this->replyHighlight = $replyHighlight;
        $this->originalQuote = $originalQuote;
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
