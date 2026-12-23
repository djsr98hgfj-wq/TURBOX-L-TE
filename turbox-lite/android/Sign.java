import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;

import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Signs an APK (v2) with a PKCS12 key and verifies the result. Usage: Sign ks pass alias in.apk out.apk */
public class Sign {
    public static void main(String[] a) throws Exception {
        String ks = a[0], pass = a[1], alias = a[2], in = a[3], out = a[4];
        KeyStore k = KeyStore.getInstance("PKCS12");
        FileInputStream f = new FileInputStream(ks);
        try { k.load(f, pass.toCharArray()); } finally { f.close(); }
        PrivateKey key = (PrivateKey) k.getKey(alias, pass.toCharArray());
        List<X509Certificate> certs = new ArrayList<X509Certificate>();
        for (Certificate c : k.getCertificateChain(alias)) certs.add((X509Certificate) c);
        ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("TURBOX", key, certs).build();
        new ApkSigner.Builder(Collections.singletonList(sc))
            .setInputApk(new File(in))
            .setOutputApk(new File(out))
            .setMinSdkVersion(24)
            .setV1SigningEnabled(false) // minSdk 24: APK Signature Scheme v2 alone is what Android 7.0+ checks
            .setV2SigningEnabled(true)
            .build()
            .sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(out)).build().verify();
        System.out.println("verified=" + r.isVerified() + " v1=" + r.isVerifiedUsingV1Scheme() + " v2=" + r.isVerifiedUsingV2Scheme());
        for (Object e : r.getErrors()) System.out.println("ERROR " + e);
        for (Object w : r.getWarnings()) System.out.println("WARNING " + w);
        if (!r.isVerified()) System.exit(2);
    }
}
