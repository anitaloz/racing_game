(ns racing-game.core
  (:require [racing-game.server :as server]
            [racing-game.logic :as logic])
  (:gen-class))

(defn -main [& args]
  (let [port 8080]
    (println "🚀 Starting Racing Game Server on port" port)
    (server/start-server port)
    (logic/start-game-loop)))