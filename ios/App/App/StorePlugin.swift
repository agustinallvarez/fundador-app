import Capacitor
import StoreKit

/// Apple subscriptions for the web app (src/lib/store.ts). It only talks to StoreKit: the server asks
/// Apple about every transaction before a plan opens, and JS calls `finish` once that worked.
@objc(StorePlugin)
class StorePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "StorePlugin"
    let jsName = "Store"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unfinished", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "manage", returnType: CAPPluginReturnPromise)
    ]
    private var updates: Task<Void, Never>?

    override func load() {
        // renewals, purchases approved later by a parent, purchases made on another device
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result {
                    self?.notifyListeners("transaction", data: ["id": String(transaction.id)], retainUntilConsumed: true)
                }
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                var list: [JSObject] = []
                for product in try await Product.products(for: ids) {
                    var item: JSObject = ["id": product.id, "price": product.displayPrice]
                    if let subscription = product.subscription,
                       let offer = subscription.introductoryOffer, offer.paymentMode == .freeTrial,
                       await subscription.isEligibleForIntroOffer {
                        item["trialDays"] = Self.days(offer.period)
                    }
                    list.append(item)
                }
                call.resolve(["products": list])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func purchase(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), let user = UUID(uuidString: call.getString("userId") ?? "") else {
            call.reject("id and userId are required")
            return
        }
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [id]).first else {
                    call.reject("product not found")
                    return
                }
                switch try await product.purchase(options: [.appAccountToken(user)]) {
                case .success(.verified(let transaction)):
                    call.resolve(["status": "purchased", "id": String(transaction.id)])
                case .success(.unverified):
                    call.reject("purchase could not be verified")
                case .pending:
                    call.resolve(["status": "pending"])
                case .userCancelled:
                    call.resolve(["status": "cancelled"])
                @unknown default:
                    call.resolve(["status": "cancelled"])
                }
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func unfinished(_ call: CAPPluginCall) {
        Task {
            var ids: [String] = []
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result { ids.append(String(transaction.id)) }
            }
            call.resolve(["ids": ids])
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do {
                try await AppStore.sync()
                var ids: [String] = []
                for await result in Transaction.currentEntitlements {
                    if case .verified(let transaction) = result { ids.append(String(transaction.id)) }
                }
                call.resolve(["ids": ids])
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        let id = call.getString("id")
        Task {
            for await result in Transaction.unfinished {
                if case .verified(let transaction) = result, String(transaction.id) == id { await transaction.finish() }
            }
            call.resolve()
        }
    }

    @objc func manage(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard let scene = self.bridge?.viewController?.view.window?.windowScene else {
                call.reject("no window")
                return
            }
            do {
                try await AppStore.showManageSubscriptions(in: scene)
                call.resolve()
            } catch {
                call.reject(error.localizedDescription)
            }
        }
    }

    private static func days(_ period: Product.SubscriptionPeriod) -> Int {
        switch period.unit {
        case .day: return period.value
        case .week: return period.value * 7
        case .month: return period.value * 30
        case .year: return period.value * 365
        @unknown default: return period.value
        }
    }
}
