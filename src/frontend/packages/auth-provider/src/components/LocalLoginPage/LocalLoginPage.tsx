import React, { useEffect, useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslate, useGetIdentity } from 'react-admin';
import { Box, Card, Typography } from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import SignupForm from './SignupForm';
import LoginForm from './LoginForm';
import NewPasswordForm from './NewPasswordForm';
import ResetPasswordForm from './ResetPasswordForm';
import SimpleBox from './SimpleBox';
import { defaultScorer } from '../../passwordScorer';
import getSearchParamsRest from './getSearchParamsRest';
import { isURL, isPath } from '../../utils';

/**
 * @param {object} props Props
 * @param {boolean} props.hasSignup If to show signup form.
 * @param {boolean} props.allowUsername Indicates, if login is allowed with username (instead of email).
 * @param {function} props.onLogin Optional function to call when login is completed
 * @param {function} props.onSignup Optional function to call when signup is completed
 * @param {object} props.additionalSignupValues
 * @param {object} props.passwordScorer Scorer to evaluate and indicate password strength.
 *  Set to `null` or `false`, if you don't want password strength checks. Default is
 *  passwordStrength's `defaultScorer`.
 * @returns
 */
const LocalLoginPage = ({
  hasSignup = true,
  allowUsername = false,
  onLogin,
  onSignup,
  additionalSignupValues = {},
  passwordScorer = defaultScorer
}: any) => {
  const translate = useTranslate();
  const [searchParams] = useSearchParams();
  const isSignup = hasSignup && searchParams.has('signup');
  const isResetPassword = searchParams.has('reset_password');
  const isNewPassword = searchParams.has('new_password');
  const isLogin = !isSignup && !isResetPassword && !isNewPassword;
  const redirectTo =
    isURL(searchParams.get('redirect')) || isPath(searchParams.get('redirect')) ? searchParams.get('redirect') : '/';
  const { data: identity, isLoading } = useGetIdentity();
  const identityChecked = useRef(false);

  // Only for users already logged in. Otherwise the forms redirect themselves (e.g. onSignup must not be bypassed)
  useEffect(() => {
    if (isLoading || identityChecked.current) return;
    identityChecked.current = true;
    if (identity?.id) {
      if (onLogin) {
        onLogin(redirectTo);
      } else {
        // @ts-expect-error TS(2322): Type 'string | null' is not assignable to type 'st... Remove this comment to see the full error message
        window.location.href = redirectTo;
      }
    }
  }, [identity, isLoading, redirectTo, onLogin]);

  const [title, text] = useMemo(() => {
    if (isSignup) {
      return ['auth.action.signup', 'auth.helper.signup'];
    }
    if (isLogin) {
      return ['auth.action.login', 'auth.helper.login'];
    }
    if (isResetPassword) {
      return ['auth.action.reset_password', 'auth.helper.reset_password'];
    }
    if (isNewPassword) {
      return ['auth.action.set_new_password', 'auth.helper.set_new_password'];
    }
    return ['', ''];
  }, [isSignup, isLogin, isResetPassword, isNewPassword]);

  if (isLoading || identity?.id) return null;

  return (
    <SimpleBox title={translate(title)} text={translate(text)} icon={<LockIcon />}>
      <Card>
        {isLogin && <LoginForm onLogin={onLogin} redirectTo={redirectTo || ''} allowUsername={allowUsername} />}
        {isSignup && (
          <SignupForm
            delayBeforeRedirect={4000}
            redirectTo={redirectTo || ''}
            onSignup={onSignup}
            additionalSignupValues={additionalSignupValues}
            passwordScorer={passwordScorer}
          />
        )}
        {isResetPassword && <ResetPasswordForm />}
        {isNewPassword && <NewPasswordForm redirectTo={redirectTo || ''} passwordScorer={passwordScorer} />}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mt: -1, mb: 2 }}>
          {(isSignup || isResetPassword) && (
            <Link to={`/login?${getSearchParamsRest(searchParams)}`}>
              <Typography variant="body2">{translate('auth.action.login')}</Typography>
            </Link>
          )}
          {isLogin && (
            <>
              {hasSignup && (
                <div>
                  <Link to={`/login?signup=true&${getSearchParamsRest(searchParams)}`}>
                    <Typography variant="body2">{translate('auth.action.signup')}</Typography>
                  </Link>
                </div>
              )}
              <div>
                <Link to={`/login?reset_password=true&${getSearchParamsRest(searchParams)}`}>
                  <Typography variant="body2">{translate('auth.action.reset_password')}</Typography>
                </Link>
              </div>
            </>
          )}
        </Box>
      </Card>
    </SimpleBox>
  );
};

export default LocalLoginPage;
