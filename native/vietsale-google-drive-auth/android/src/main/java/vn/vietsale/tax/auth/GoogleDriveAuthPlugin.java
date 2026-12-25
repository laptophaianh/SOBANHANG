package vn.vietsale.tax.auth;

import android.app.Activity;
import android.content.Intent;
import android.content.IntentSender;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;

import java.util.Collections;

@CapacitorPlugin(name = "GoogleDriveAuth", requestCodes = {19071})
public class GoogleDriveAuthPlugin extends Plugin {
    private static final int REQUEST_AUTHORIZE = 19071;
    private static final String DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
    private PluginCall pendingCall;
    private String pendingCallId;

    @PluginMethod
    public void authorize(PluginCall call) {
        try {
            AuthorizationRequest request = AuthorizationRequest.builder()
                .setRequestedScopes(Collections.singletonList(new Scope(DRIVE_SCOPE)))
                .build();
            Identity.getAuthorizationClient(getActivity()).authorize(request)
                .addOnSuccessListener(result -> handleAuthorizationResult(call, result))
                .addOnFailureListener(error -> call.reject("Google không cấp quyền Drive: " + error.getMessage(), error));
        } catch (Exception error) {
            call.reject("Không thể khởi tạo Google Authorization: " + error.getMessage(), error);
        }
    }

    private void handleAuthorizationResult(PluginCall call, AuthorizationResult result) {
        if (result.hasResolution()) {
            if (result.getPendingIntent() == null) {
                call.reject("Google yêu cầu cấp quyền nhưng không trả về màn hình xác nhận.");
                return;
            }
            pendingCall = call;
            pendingCallId = call.getCallbackId();
            getBridge().saveCall(call);
            try {
                getActivity().startIntentSenderForResult(
                    result.getPendingIntent().getIntentSender(), REQUEST_AUTHORIZE,
                    null, 0, 0, 0
                );
            } catch (IntentSender.SendIntentException error) {
                pendingCall = null;
                pendingCallId = null;
                call.reject("Không mở được màn hình cấp quyền Google: " + error.getMessage(), error);
            }
        } else {
            resolveToken(call, result);
        }
    }

    @Override
    protected void handleOnActivityResult(int requestCode, int resultCode, Intent data) {
        super.handleOnActivityResult(requestCode, resultCode, data);
        if (requestCode != REQUEST_AUTHORIZE) return;
        PluginCall call = pendingCall != null ? pendingCall : (pendingCallId != null ? getBridge().getSavedCall(pendingCallId) : null);
        pendingCall = null;
        pendingCallId = null;
        if (call == null) return;
        if (resultCode != Activity.RESULT_OK || data == null) {
            call.reject("Bạn đã hủy hoặc chưa cấp quyền truy cập Google Drive.");
            getBridge().releaseCall(call);
            return;
        }
        try {
            AuthorizationResult result = Identity.getAuthorizationClient(getActivity()).getAuthorizationResultFromIntent(data);
            if (result.hasResolution()) {
                handleAuthorizationResult(call, result);
            } else {
                resolveToken(call, result);
                getBridge().releaseCall(call);
            }
        } catch (ApiException error) {
            call.reject("Google xác thực quyền Drive thất bại: " + error.getStatusCode() + " - " + error.getMessage(), error);
            getBridge().releaseCall(call);
        } catch (Exception error) {
            call.reject("Không đọc được kết quả cấp quyền Google: " + error.getMessage(), error);
            getBridge().releaseCall(call);
        }
    }

    private void resolveToken(PluginCall call, AuthorizationResult result) {
        String token = result.getAccessToken();
        if (token == null || token.isEmpty()) {
            call.reject("Google không trả về access token. Vui lòng thử đăng nhập lại.");
            return;
        }
        JSObject response = new JSObject();
        response.put("accessToken", token);
        response.put("expiresIn", 3600);
        response.put("grantedScopes", result.getGrantedScopes());
        call.resolve(response);
    }
}
