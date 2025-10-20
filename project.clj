(defproject racing-game "0.1.0-SNAPSHOT"
  :description "Multiplayer racing game"
  :url "https://github.com/yourname/racing-game"
  :license {:name "MIT"
            :url "https://opensource.org/licenses/MIT"}
  :dependencies [[org.clojure/clojure "1.11.1"]
                 [org.clojure/core.async "1.6.673"]
                 [http-kit "2.7.0"]
                 [org.clojure/data.json "2.4.0"]
                 [compojure "1.6.2"]
                 [ring/ring-defaults "0.3.4"]]
  :main racing-game.core
  :repl-options {:init-ns racing-game.core})