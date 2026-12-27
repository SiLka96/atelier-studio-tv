package com.atelier.studio

import android.app.Activity
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONArray
import org.json.JSONObject

/**
 * JavaScript bridge exposing Google Play Billing 7.1.1 to the Atelier WebView
 * as window.AtelierNativeBilling.
 */
class BillingBridge(
    private val activity: Activity,
    private val webView: WebView
) : PurchasesUpdatedListener {

    private val mainHandler = Handler(Looper.getMainLooper())
    private val prefs = activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private var isReady = false

    private val billingClient: BillingClient = BillingClient.newBuilder(activity)
        .setListener(this)
        .enablePendingPurchases(
            PendingPurchasesParams.newBuilder()
                .enableOneTimeProducts()
                .build()
        )
        .build()

    init {
        connectIfNeeded()
    }

    @JavascriptInterface
    fun getPlatform(): String = "android-tv"

    @JavascriptInterface
    fun purchase(planType: String) {
        val normalizedPlan = planType.trim().lowercase()
        val (productId, billingProductType) = mapPlanToProduct(normalizedPlan)
        connectIfNeeded {
            val productList = listOf(
                QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(productId)
                    .setProductType(billingProductType)
                    .build()
            )
            val params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build()

            billingClient.queryProductDetailsAsync(params) { billingResult, productDetailsList ->
                if (billingResult.responseCode != BillingClient.BillingResponseCode.OK ||
                    productDetailsList.isEmpty()
                ) {
                    emitCallback(
                        action = "purchase",
                        ok = false,
                        plan = normalizedPlan,
                        message = billingResult.debugMessage.ifBlank { "Product unavailable" }
                    )
                    return@queryProductDetailsAsync
                }

                val details = productDetailsList.first()
                val productDetailsParamsBuilder =
                    BillingFlowParams.ProductDetailsParams.newBuilder()
                        .setProductDetails(details)

                if (billingProductType == BillingClient.ProductType.SUBS) {
                    val offerToken = details.subscriptionOfferDetails
                        ?.firstOrNull()
                        ?.offerToken
                    if (offerToken != null) {
                        productDetailsParamsBuilder.setOfferToken(offerToken)
                    }
                }

                val flowParams = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(listOf(productDetailsParamsBuilder.build()))
                    .build()

                mainHandler.post {
                    val launchResult = billingClient.launchBillingFlow(activity, flowParams)
                    if (launchResult.responseCode != BillingClient.BillingResponseCode.OK) {
                        emitCallback(
                            action = "purchase",
                            ok = false,
                            plan = normalizedPlan,
                            message = launchResult.debugMessage.ifBlank { "Failed to launch billing flow" }
                        )
                    }
                }
            }
        }
    }

    @JavascriptInterface
    fun restorePurchases() {
        connectIfNeeded {
            val restoredIds = mutableListOf<String>()
            val querySub = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
            val queryInApp = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP)
                .build()

            billingClient.queryPurchasesAsync(querySub) { subResult, subPurchases ->
                if (subResult.responseCode == BillingClient.BillingResponseCode.OK) {
                    subPurchases
                        .filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
                        .forEach { purchase ->
                            acknowledgeIfNeeded(purchase)
                            restoredIds.addAll(purchase.products)
                        }
                }

                billingClient.queryPurchasesAsync(queryInApp) { inAppResult, inAppPurchases ->
                    if (inAppResult.responseCode == BillingClient.BillingResponseCode.OK) {
                        inAppPurchases
                            .filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
                            .forEach { purchase ->
                                acknowledgeIfNeeded(purchase)
                                restoredIds.addAll(purchase.products)
                            }
                    }

                    val distinctIds = restoredIds.distinct()
                    persistSubscriptionState(distinctIds)

                    val payload = JSONObject().apply {
                        put("action", "restore")
                        put("ok", true)
                        put("activeProducts", JSONArray(distinctIds))
                    }
                    dispatchToWeb(payload)
                }
            }
        }
    }

    override fun onPurchasesUpdated(
        billingResult: BillingResult,
        purchases: MutableList<Purchase>?
    ) {
        when (billingResult.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                val purchased = purchases.orEmpty()
                    .filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }
                purchased.forEach { acknowledgeIfNeeded(it) }

                val products = purchased.flatMap { it.products }.distinct()
                if (products.isNotEmpty()) {
                    persistSubscriptionState(products)
                }

                val payload = JSONObject().apply {
                    put("action", "purchase")
                    put("ok", true)
                    put("activeProducts", JSONArray(products))
                }
                dispatchToWeb(payload)
            }

            BillingClient.BillingResponseCode.USER_CANCELED -> {
                emitCallback(
                    action = "purchase",
                    ok = false,
                    plan = "",
                    message = "cancelled"
                )
            }

            else -> {
                emitCallback(
                    action = "purchase",
                    ok = false,
                    plan = "",
                    message = billingResult.debugMessage.ifBlank { "Billing error" }
                )
            }
        }
    }

    fun destroy() {
        if (billingClient.isReady) {
            billingClient.endConnection()
        }
        isReady = false
    }

    private fun persistSubscriptionState(activeProducts: List<String>) {
        val isPro = activeProducts.any {
            it == PRODUCT_LIFETIME || it == PRODUCT_ANNUAL || it == PRODUCT_MONTHLY
        }
        val plan = when {
            activeProducts.contains(PRODUCT_LIFETIME) -> "lifetime"
            activeProducts.contains(PRODUCT_ANNUAL) -> "annual"
            activeProducts.contains(PRODUCT_MONTHLY) -> "monthly"
            else -> "free"
        }

        val current = try {
            val raw = prefs.getString(KEY_SUBSCRIPTION, null)
            if (!raw.isNullOrBlank()) JSONObject(raw) else JSONObject()
        } catch (_: Exception) {
            JSONObject()
        }

        current.put("tier", if (isPro) "pro" else "free")
        current.put("plan", plan)
        current.put("active", isPro)
        current.put("source", "google-play")
        current.put("activeProducts", JSONArray(activeProducts))
        current.put("updatedAt", System.currentTimeMillis())

        prefs.edit().putString(KEY_SUBSCRIPTION, current.toString()).apply()
    }

    private fun connectIfNeeded(onConnected: (() -> Unit)? = null) {
        if (isReady && billingClient.isReady) {
            onConnected?.invoke()
            return
        }

        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(billingResult: BillingResult) {
                isReady = billingResult.responseCode == BillingClient.BillingResponseCode.OK
                if (isReady) {
                    onConnected?.invoke()
                } else if (onConnected != null) {
                    emitCallback(
                        action = "billing",
                        ok = false,
                        plan = "",
                        message = billingResult.debugMessage.ifBlank { "Billing unavailable" }
                    )
                }
            }

            override fun onBillingServiceDisconnected() {
                isReady = false
            }
        })
    }

    private fun acknowledgeIfNeeded(purchase: Purchase) {
        if (purchase.isAcknowledged) return
        val params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(purchase.purchaseToken)
            .build()
        billingClient.acknowledgePurchase(params) { /* no-op */ }
    }

    private fun mapPlanToProduct(planType: String): Pair<String, String> =
        when (planType.lowercase()) {
            "lifetime" -> PRODUCT_LIFETIME to BillingClient.ProductType.INAPP
            "annual", "yearly" -> PRODUCT_ANNUAL to BillingClient.ProductType.SUBS
            else -> PRODUCT_MONTHLY to BillingClient.ProductType.SUBS
        }

    private fun emitCallback(
        action: String,
        ok: Boolean,
        plan: String,
        message: String
    ) {
        val payload = JSONObject().apply {
            put("action", action)
            put("ok", ok)
            if (plan.isNotEmpty()) put("plan", plan)
            put("message", message)
        }
        dispatchToWeb(payload)
    }

    private fun dispatchToWeb(payload: JSONObject) {
        val js =
            "window.__atelierNativeBillingCallback && window.__atelierNativeBillingCallback($payload);"
        mainHandler.post {
            webView.evaluateJavascript(js, null)
        }
    }

    companion object {
        const val PREFS_NAME = "atelier_prefs"
        const val KEY_SUBSCRIPTION = "subscription_json"

        const val PRODUCT_MONTHLY = "atelier_pro_monthly"
        const val PRODUCT_ANNUAL = "atelier_pro_annual"
        const val PRODUCT_LIFETIME = "atelier_pro_lifetime"
    }
}
