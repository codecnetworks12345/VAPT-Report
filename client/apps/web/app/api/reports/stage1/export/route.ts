/**
 * POST /api/reports/stage1/export — Stage 1 .docx download.
 */
import { NextResponse } from 'next/server';
import type { Stage1ReportData } from '@cyberops/types';
import { runReportGenerator, sanitizeFileName } from '@/lib/reports/spawn-helper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface Body {
  data: Stage1ReportData;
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

  const payload = JSON.stringify(body.data);
  const fileName = sanitizeFileName(
    body.fileName ?? `First Audit Report - ${body.data.scope} ${body.data.client.name} v1.0.docx`,
  );

  try {
    const bytes = await runReportGenerator('generate_stage1.py', payload);
    return new NextResponse(bytes as unknown as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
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
