package vn.vietsale.tax.auth;

import android.app.Activity;
import android.accounts.Account;
import android.content.Intent;

import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.activity.result.IntentSenderRequest;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.RevokeAccessRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;

import java.util.Collections;
import android.content.SharedPreferences;

@CapacitorPlugin(name = "GoogleDriveAuth")
public class GoogleDriveAuthPlugin extends Plugin {
    private static final String DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private ActivityResultLauncher<IntentSenderRequest> authorizationLauncher;
    private String pendingCallId;

    @Override
    public void load() {
        super.load();
        // Capacitor 7 uses AndroidX Activity Result APIs. Register this launcher
        // during plugin initialization, not via the deprecated requestCode callback.
        authorizationLauncher = getBridge().registerForActivityResult(
            new ActivityResultContracts.StartIntentSenderForResult(),
            this::handleAuthorizationActivityResult
        );
    }

    @PluginMethod
    public void getAccessToken(PluginCall call) {
        try {
            AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_SCOPE)))
                .build();
            Identity.getAuthorizationClient(getActivity()).authorize(request)
                .addOnSuccessListener(result -> {
                    if (result.hasResolution()) {
                        call.reject("NEEDS_LOGIN: Google Drive cần được cấp quyền lần đầu hoặc cấp lại quyền trong Cài đặt.");
                    } else {
                        resolveToken(call, result);
                    }
                })
                .addOnFailureListener(error -> call.reject(
                    "Không thể lấy lại quyền Google Drive: " + error.getClass().getSimpleName()
                        + (error.getMessage() == null ? "" : " - " + error.getMessage()), error));
        } catch (Exception error) {
            call.reject("Không thể kiểm tra phiên Google Drive: " + error.getClass().getSimpleName()
                + (error.getMessage() == null ? "" : " - " + error.getMessage()), error);
        }
    }

    @PluginMethod
    public void disconnect(PluginCall call) {
        try {
            SharedPreferences preferences = getContext().getSharedPreferences("google_drive_auth", Activity.MODE_PRIVATE);
            String accountName = preferences.getString("account_name", null);
            if (accountName == null || accountName.trim().isEmpty()) {
                call.resolve();
                return;
            }
            Account account = new Account(accountName, "com.google");
            RevokeAccessRequest request = RevokeAccessRequest.builder()
                .setAccount(account)
                .setScopes(Collections.singletonList(new Scope(DRIVE_SCOPE)))
                .build();
            Identity.getAuthorizationClient(getActivity())
                .revokeAccess(request)
                .addOnSuccessListener(unused -> {
                    preferences.edit().remove("account_name").apply();
                    call.resolve();
                })
                .addOnFailureListener(error -> call.reject(
                    "Không thể thu hồi quyền Google Drive: " + error.getClass().getSimpleName()
                        + (error.getMessage() == null ? "" : " - " + error.getMessage()), error));
        } catch (Exception error) {
            call.reject("Không thể ngắt quyền Google Drive: " + error.getClass().getSimpleName()
                + (error.getMessage() == null ? "" : " - " + error.getMessage()), error);
        }
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        if (pendingCallId != null) {
            call.reject("Đang có một yêu cầu cấp quyền Google Drive chưa kết thúc. Vui lòng đợi hoặc mở lại ứng dụng.");
            return;
        }
        if (authorizationLauncher == null) {
            call.reject("Google Authorization chưa sẵn sàng. Vui lòng đóng và mở lại ứng dụng.");
            return;
        }
        try {
            AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_SCOPE)))
                .build();

            Identity.getAuthorizationClient(getActivity()).authorize(request)
                .addOnSuccessListener(result -> handleAuthorizationResult(call, result))
                .addOnFailureListener(error -> call.reject(
                    "Google không khởi tạo được yêu cầu quyền Drive: " + error.getClass().getSimpleName()
                        + (error.getMessage() == null ? "" : " - " + error.getMessage()), error));
        } catch (Exception error) {
            call.reject("Không thể khởi tạo Google Authorization: " + error.getClass().getSimpleName()
                + (error.getMessage() == null ? "" : " - " + error.getMessage()), error);
        }
    }

    private void handleAuthorizationResult(PluginCall call, AuthorizationResult result) {
        if (result.hasResolution()) {
            if (result.getPendingIntent() == null) {
                call.reject("Google yêu cầu xác nhận quyền Drive nhưng không trả về màn hình cấp quyền.");
                return;
            }
            pendingCallId = call.getCallbackId();
            getBridge().saveCall(call);
            try {
                IntentSenderRequest senderRequest = new IntentSenderRequest.Builder(
                    result.getPendingIntent().getIntentSender()
                ).build();
                authorizationLauncher.launch(senderRequest);
            } catch (Exception error) {
                pendingCallId = null;
                getBridge().releaseCall(call);
                call.reject("Không mở được màn hình cấp quyền Google: " + error.getClass().getSimpleName()
                    + (error.getMessage() == null ? "" : " - " + error.getMessage()), error);
            }
        } else {
            resolveToken(call, result);
        }
    }

    private void handleAuthorizationActivityResult(ActivityResult activityResult) {
        String callId = pendingCallId;
        pendingCallId = null;
        PluginCall call = callId == null ? null : getBridge().getSavedCall(callId);
        if (call == null) return;

        if (activityResult == null) {
            call.reject("Google Authorization không trả về ActivityResult (resultCode không xác định). Hãy thử lại và kiểm tra Google Play services.");
            getBridge().releaseCall(call);
            return;
        }

        Intent data = activityResult.getData();
        if (activityResult.getResultCode() != Activity.RESULT_OK) {
            int resultCode = activityResult.getResultCode();
            String detail = data == null ? "Google không gửi dữ liệu phản hồi." : "Google đã gửi dữ liệu phản hồi nhưng đánh dấu yêu cầu bị hủy.";
            if (data != null) {
                try {
                    Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(data);
                } catch (ApiException error) {
                    detail = "Google Identity status=" + error.getStatusCode() + ": " + error.getStatusMessage();
                } catch (Exception error) {
                    detail = "Không giải mã được phản hồi Google: " + error.getClass().getSimpleName()
                        + (error.getMessage() == null ? "" : " - " + error.getMessage());
                }
            }
            call.reject("Google Authorization trả về resultCode=" + resultCode + ". " + detail
                + " Kiểm tra SHA-1 của APK, tài khoản Google trên máy và cập nhật Google Play services trước khi thử lại.");
            getBridge().releaseCall(call);
            return;
        }

        if (data == null) {
            call.reject("Google trả về RESULT_OK nhưng không có dữ liệu cấp quyền. Hãy thử lại.");
            getBridge().releaseCall(call);
            return;
        }

        try {
            AuthorizationResult result = Identity.getAuthorizationClient(getActivity())
                .getAuthorizationResultFromIntent(data);
            if (result.hasResolution()) {
                // A second resolution is unusual; report it clearly rather than treating it as cancellation.
                call.reject("Google vẫn yêu cầu xác nhận quyền Drive. Vui lòng thử đăng nhập lại.");
            } else {
                resolveToken(call, result);
            }
        } catch (ApiException error) {
            call.reject("Google xác thực quyền Drive thất bại (mã " + error.getStatusCode() + "): "
                + error.getMessage(), error);
        } catch (Exception error) {
            call.reject("Không đọc được kết quả cấp quyền Google: " + error.getClass().getSimpleName()
                + (error.getMessage() == null ? "" : " - " + error.getMessage()), error);
        } finally {
            getBridge().releaseCall(call);
        }
    }

    private void resolveToken(PluginCall call, AuthorizationResult result) {
        String token = result.getAccessToken();
        if (token == null || token.isEmpty()) {
            call.reject("Google không trả về access token cho quyền Drive. Vui lòng thử đăng nhập lại.");
            return;
        }
        // Persist the selected Google account for the current Play Services revoke API.
        try {
            com.google.android.gms.auth.api.signin.GoogleSignInAccount googleAccount = result.toGoogleSignInAccount();
            if (googleAccount != null && googleAccount.getEmail() != null) {
                getContext().getSharedPreferences("google_drive_auth", Activity.MODE_PRIVATE)
                    .edit().putString("account_name", googleAccount.getEmail()).apply();
            }
        } catch (Exception ignored) {
            // Token authorization remains usable if account metadata is unavailable.
        }
        JSObject response = new JSObject();
        response.put("accessToken", token);
        response.put("expiresIn", 3600);
        response.put("grantedScopes", result.getGrantedScopes());
        call.resolve(response);
    }
}
