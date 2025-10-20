(ns racing-game.server
  (:require [org.httpkit.server :as http-kit]
            [clojure.core.async :as async]
            [clojure.data.json :as json]
            [compojure.core :refer [defroutes GET]]
            [compojure.route :as route]
            [ring.middleware.defaults :refer [wrap-defaults site-defaults]]
            [racing-game.game-state :as game-state]))

;; Каналы для коммуникации
(def command-chan (async/chan 100))

(defn send-to-player [playerId message]
  (when-let [channel (get-in @game-state/game-state [:connections playerId])]
    (try
      (http-kit/send! channel (json/write-str message))
      (catch Exception e
        (println "❌ Error sending to player" playerId ":" (.getMessage e))))))

(defn broadcast-to-all [message]
  (doseq [[playerId channel] (:connections @game-state/game-state)]
    (try
      (http-kit/send! channel (json/write-str message))
      (catch Exception e
        (println "❌ Error broadcasting to" playerId ":" (.getMessage e))))))

(defn websocket-handler [request]
  (println "🌐 WebSocket connection request received")
  (http-kit/with-channel request channel
                         (let [player-id (str (java.util.UUID/randomUUID))]  ;; используем player-id вместо playerId
                           (println "🔗 NEW WebSocket connection established:" player-id)

                           ;; Регистрируем новое соединение
                           (swap! game-state/game-state assoc-in [:connections player-id] channel)
                           (println "📝 Registered connection for player:" player-id)

                           ;; ОТПРАВКА WELCOME СООБЩЕНИЯ
                           (println "📤 Sending welcome message...")
                           (let [welcome-message {:type :welcome
                                                  :playerId player-id  ;; отправляем как playerId
                                                  :message "Welcome to Racing Game!"}]
                             (println "📦 Welcome message data:" welcome-message)

                             (try
                               (http-kit/send! channel (json/write-str welcome-message))
                               (println "✅ Welcome message sent successfully to player:" player-id)
                               (catch Exception e
                                 (println "❌ ERROR sending welcome message:" (.getMessage e)))))

                           ;; Обработка входящих сообщений - ИСПРАВЛЕНИЕ ЗДЕСЬ!
                           (http-kit/on-receive channel
                                                (fn [data]
                                                  (println "=== 📨 WEB SOCKET DATA RECEIVED ===")
                                                  (println "From player:" player-id)  ;; используем player-id из замыкания
                                                  (println "Raw data:" data)

                                                  (try
                                                    (let [command (json/read-str data :key-fn keyword)]
                                                      (println "✅ Successfully parsed command:" command)

                                                      ;; ВАЖНО: используем player-id, а не playerId
                                                      (async/put! command-chan {:player-id player-id :command command})  ;; исправлено!
                                                      (println "✅ Command placed in channel"))

                                                    (catch Exception e
                                                      (println "❌ ERROR parsing JSON:" (.getMessage e))))))

                           ;; Обработка закрытия соединения
                           (http-kit/on-close channel
                                              (fn [status]
                                                (println "🔌 WebSocket CLOSED for player:" player-id)  ;; используем player-id
                                                (swap! game-state/game-state
                                                       (fn [state]
                                                         (-> state
                                                             (update :connections dissoc player-id)  ;; используем player-id
                                                             (update :players dissoc player-id)))))))))  ;; используем player-id
;; HTTP маршруты
(defroutes app-routes
           (GET "/ws" [] websocket-handler)
           (GET "/" []
             (fn [req]
               {:status 200
                :headers {"Content-Type" "text/html"}
                :body (slurp "resources/public/index.html")}))
           (route/resources "/")
           (route/not-found "Not Found"))

(def app (wrap-defaults app-routes site-defaults))

(defn start-server [port]
  (println "✅ Starting HTTP server on port" port)
  (http-kit/run-server app {:port port}))