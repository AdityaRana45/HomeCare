<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>{{ $heading }}</title>
</head>
<body style="margin:0;padding:24px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
    <div style="background:#1e293b;padding:20px 24px;color:#ffffff;">
      <strong style="font-size:20px;">Home<span style="color:#a5b4fc;">Care</span></strong>
      <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Trusted Home Maintenance Platform</div>
    </div>

    <div style="padding:24px;">
      <h2 style="margin:0 0 12px 0;font-size:20px;color:#0f172a;">{{ $heading }}</h2>
      <p style="margin:0 0 14px 0;font-size:14px;color:#334155;">
        Hi <strong>{{ $recipientName }}</strong>,
      </p>

      @foreach ($lines as $line)
        <p style="margin:0 0 10px 0;font-size:14px;line-height:1.55;color:#334155;">
          {{ $line }}
        </p>
      @endforeach

      @if (!empty($ctaLabel) && !empty($ctaUrl))
        <div style="margin-top:20px;">
          <a
            href="{{ $ctaUrl }}"
            style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:10px;font-size:14px;font-weight:bold;"
          >
            {{ $ctaLabel }}
          </a>
        </div>
      @endif
    </div>

    <div style="background:#f8fafc;padding:14px 24px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
      This is an automated email from HomeCare.
    </div>
  </div>
</body>
</html>
