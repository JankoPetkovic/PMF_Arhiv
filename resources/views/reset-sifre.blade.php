<!DOCTYPE html>
<html lang="sr-Cyrl">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <title>Код за ресетовање шифре — ПМФ Архив</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;">
        <tr>
            <td align="center" style="padding:32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
                       style="max-width:560px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:8px;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
                    <tr>
                        <td style="padding:28px 32px 8px 32px;">
                            <p style="margin:0;font-size:14px;font-weight:bold;letter-spacing:1px;color:#71717a;">ПМФ АРХИВ</p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:0 32px 24px 32px;">
                            <h1 style="margin:16px 0 16px 0;font-size:20px;line-height:28px;color:#18181b;">Код за ресетовање шифре</h1>

                            <p style="margin:0 0 16px 0;font-size:15px;line-height:24px;">
                                Здраво,
                            </p>

                            <p style="margin:0 0 24px 0;font-size:15px;line-height:24px;">
                                За налог <strong>{{ $mejl }}</strong> затражено је ресетовање шифре.
                                Унесите овај код на страници на којој сте захтев послали:
                            </p>

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                                <tr>
                                    <td align="center" bgcolor="#f4f4f5"
                                        style="padding:16px 28px;border:1px solid #e4e4e7;border-radius:6px;
                                               font-family:'Courier New',Courier,monospace;font-size:30px;
                                               font-weight:bold;letter-spacing:7px;color:#18181b;">
                                        {{ $kod }}
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 16px 0;font-size:15px;line-height:24px;">
                                Код важи {{ $trajanje }} минута и може се искористити само једном.
                            </p>

                            <p style="margin:0;font-size:15px;line-height:24px;">
                                Ако нисте тражили ресетовање шифре, слободно занемарите ову поруку — ваша шифра
                                остаје непромењена. Код никоме не прослеђујте.
                            </p>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:16px 32px 28px 32px;border-top:1px solid #e4e4e7;">
                            <p style="margin:0;font-size:12px;line-height:18px;color:#71717a;">
                                Ову поруку сте добили јер је на адреси {{ $mejl }} затражено ресетовање шифре
                                на сајту ПМФ Архив. На ову адресу не одговарајте — за помоћ пишите на
                                jankopetkovic@pmf-arhiv.com.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
