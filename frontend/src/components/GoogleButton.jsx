import { GoogleLogin } from "@react-oauth/google";

export default function GoogleButton({ onSuccess, onError }) {
  return (
    <div className="google-wrap">
      <GoogleLogin
        onSuccess={(response) => response.credential ? onSuccess(response.credential) : onError("Google credential olinmadi")}
        onError={() => onError("Google orqali kirishda xatolik yuz berdi")}
        text="continue_with"
        shape="rectangular"
        width="320"
      />
    </div>
  );
}
