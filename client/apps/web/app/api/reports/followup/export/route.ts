/**
 * POST /api/reports/followup/export — Follow-up Audit Report .docx download.
 *
 * Body: { data: FollowUpReportData, fileName?: string }
 * Out:  binary .docx
 */
import { NextResponse } from 'next/server';
import type { FollowUpReportData } from '@cyberops/types';
import { runReportGenerator, sanitizeFileName } from '@/lib/reports/spawn-helper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Body {
  data: FollowUpReportData;
  fileName?: string;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: 'Body must be valid JSON.' }, { status: 400 });
  }
  if (!body?.data || typeof body.data !== 'object') {
    return NextResponse.json({ error: 'Missing data.' }, { status: 400 });
  }

  const data = body.data;
  const payload = JSON.stringify(data);
  const fileName = sanitizeFileName(
    body.fileName ??
      `Follow up Audit Report - ${data.scope} ${data.client.name} v1.${data.iteration ?? 1}.docx`,
  );

  try {
    const bytes = await runReportGenerator('generate_followup.py', payload);
    return new NextResponse(bytes as unknown as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'DOCX generation failed.', detail: (err as Error).message },
      { status: 500 },
    );
  }
}
