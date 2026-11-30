import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Authenticate with Supabase
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        {
          success: false,
          error: error?.message || 'Invalid email or password.',
        },
        { status: 401 }
      );
    }

    // Verify manager allowlist authorization
    const envEmails = (process.env.MANAGER_EMAILS || 'amanrajbhar199918@gmail.com,friendsphotoaman2@gmail.com')
      .split(',')
      .map(e => e.trim().toLowerCase());

    let isAllowed = envEmails.includes(cleanEmail);

    if (!isAllowed) {
      try {
        const admin = createAdminClient();
        const { data: mgrRow } = await admin
          .from('allowed_managers')
          .select('email')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (mgrRow) isAllowed = true;
      } catch {
        // ignore
      }
    }

    if (!isAllowed) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          error: 'Access denied: This email is not authorized as a cafe manager.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Authentication failed.',
      },
      { status: 500 }
    );
  }
}
