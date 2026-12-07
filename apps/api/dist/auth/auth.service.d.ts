import { DeleteCredentialInput, LoginResult, PasskeyLoginOptionsInput, ValidatePasskeyInput } from './auth.types';
export declare class AuthService {
    login(identityId: string, password: string): Promise<LoginResult>;
    getIdentityByEmail(email: string): Promise<LoginResult>;
    passkeyLoginOptions(input: PasskeyLoginOptionsInput, origin?: string): Promise<LoginResult>;
    validatePasskey(input: ValidatePasskeyInput, origin?: string): Promise<LoginResult>;
    getCredentials(identityId: string): Promise<LoginResult>;
    deleteCredential(input: DeleteCredentialInput): Promise<LoginResult>;
    private request;
    private toResult;
    private isLoginResult;
}
