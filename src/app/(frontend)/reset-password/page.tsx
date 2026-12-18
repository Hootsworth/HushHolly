import Link from 'next/link'
import Masthead from '@/components/Masthead'
import { PanelHeading } from '@/components/Panel'
import ResetPasswordForm from '@/components/ResetPasswordForm'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  const cleanToken = typeof token === 'string' ? token.trim() : ''

  return (
    <>
      <Masthead>
        <Link href="/" className="ink-link">
          Back home
        </Link>
      </Masthead>
      <main className="page-width py-10 sm:py-16">
        <div className="arrive mx-auto w-[92vw] max-w-[490px] border border-rule bg-paper bg-[url('/paper.svg')] shadow-[0_18px_60px_#2b100b18]">
          <div className="ribbon h-2" />
          <div className="px-5 pt-6 pb-7 sm:px-10 sm:pb-9">
            {cleanToken ? (
              <>
                <PanelHeading
                  art="present"
                  title={
                    <>
                      Choose a new <em className="text-cherry">password</em>
                    </>
                  }
                >
                  Pick a new password with at least 8 characters.
                </PanelHeading>
                <ResetPasswordForm token={cleanToken} />
              </>
            ) : (
              <>
                <PanelHeading
                  art="invite"
                  title={
                    <>
                      Reset your <em className="text-cherry">password</em>
                    </>
                  }
                >
                  Use <strong>Forgot password?</strong> on the sign-in screen to get a 6-digit reset
                  code and set a new password right away.
                </PanelHeading>
                <Link href="/" className="primary-button mt-6 w-full">
                  Return to Hush Holly
                </Link>
              </>
            )}
          </div>
        </div>
      </main>
    </>
  )
}
