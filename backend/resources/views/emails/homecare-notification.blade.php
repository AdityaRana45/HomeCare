<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>{{ $heading }}</title>
</head>
<body style="margin:0;padding:24px;background:#e7efe9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#fafcf9;border-radius:16px;overflow:hidden;border:1px solid #cfe0d5;">
    <div style="background:#1e293b;padding:20px 24px;color:#ffffff;">
      <strong style="font-size:20px;">Home<span style="color:#34d399;">Maintenance</span></strong>
      <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Trusted Home Maintenance Platform</div>
    </div>

    <div style="padding:24px;">
      <h2 style="margin:0 0 12px 0;font-size:20px;color:#0f172a;">{{ $heading }}</h2>
      <p style="margin:0 0 14px 0;font-size:14px;color:#334155;">
        Hi <strong>{{ $recipientName }}</strong>,
      </p>

      @if (!empty($replyHighlight))
        <div style="margin:0 0 16px 0;padding:14px 16px;background:#ecfdf5;border-left:4px solid #10b981;border-radius:8px;font-size:15px;line-height:1.6;color:#0f172a;">
          <div style="font-size:11px;font-weight:bold;letter-spacing:0.8px;text-transform:uppercase;color:#047857;margin-bottom:6px;">
            Support Response
          </div>
          {!! nl2br(e($replyHighlight)) !!}
        </div>
      @endif

      @if (!empty($originalQuote))
        <div style="margin:0 0 16px 0;padding:10px 14px;background:#f1f5f9;border-left:3px solid #94a3b8;border-radius:6px;font-size:13px;line-height:1.5;color:#475569;">
          <strong style="color:#334155;">Your original message:</strong><br />
          &ldquo;{{ $originalQuote }}&rdquo;
        </div>
      @endif

      @foreach ($lines as $line)
        <p style="margin:0 0 10px 0;font-size:14px;line-height:1.55;color:#334155;">
          {{ $line }}
        </p>
      @endforeach

      @if (!empty($otpCode))
        <div style="margin:18px 0;padding:16px;background:#ecfdf5;border:1.5px dashed #10b981;border-radius:12px;text-align:center;">
          <div style="font-size:11px;font-weight:bold;letter-spacing:1.2px;color:#047857;text-transform:uppercase;margin-bottom:6px;">
            One-Time Verification Code
          </div>
          <div style="font-family:'Courier New',Courier,monospace;font-size:30px;font-weight:800;letter-spacing:6px;color:#065f46;user-select:all;-webkit-user-select:all;">
            {{ $otpCode }}
          </div>
          <div style="font-size:12px;color:#475569;margin-top:6px;">
            Double-click or tap &amp; hold the code above to copy
          </div>
        </div>
      @endif

      @if (!empty($ctaLabel) && !empty($ctaUrl))
        <div style="margin-top:20px;">
          <a
            href="{{ $ctaUrl }}"
            style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:bold;"
          >
            {{ $ctaLabel }}
          </a>
        </div>
      @endif
    </div>

    <div style="background:#f1f6f3;padding:14px 24px;font-size:12px;color:#64748b;border-top:1px solid #d9e5dd;">
      {{ !empty($replyHighlight) ? 'HomeMaintenance Support • Simply reply to this email anytime.' : 'This is an automated email from HomeMaintenance.' }}
    </div>
  </div>
</body>
</html>
