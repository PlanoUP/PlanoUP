Attribute VB_Name = "AtualizarTQ122236_SEM02"
Option Explicit

'==========================================================================================
' TQ-1222.36 - LANCAMENTO DO AVANCO DA SEM 02 (acompanhamento semanal REV6)  -  REV01
'
' Avanco lancado pela contratada no acompanhamento semanal, aplicado no MS Project com
' todo o avanco ate a DATA LIMITE (09/12/2026):
'   - 100% com termino agendado <= limite  -> % Concluida = 100
'   - 100% com termino agendado  > limite  -> Termino real = TERMINO_REAL_PADRAO
'   - % parcial                             -> % Concluida = valor; avisa no log se a parte
'                                              concluida (campo Parar) passar do limite
' Lancamentos com inicio programado DEPOIS do limite NAO sao aplicados: ficam no log como
' "AGUARDANDO DATA REAL" (camaras de espuma 192 a 196).
'
' FASE INICIAL (opcional, a macro pergunta): pre-parada e liberacao operacional que estao
' em 0% no MPP (23 atividades, out-dez/2025) -> 100% com as datas programadas.
'
' Chave = ID exclusivo. Confere o nome antes de lancar; se nao bater, pula e avisa.
' Nao reduz avanco, nao cria restricoes, nao mexe em resumos, LB nem data de status.
' SIMULAR so gera o log. APLICAR usa uma unica transacao de desfazer (Ctrl+Z desfaz tudo)
' e NAO salva o arquivo. Log CSV (;) na pasta do .mpp.
'==========================================================================================

Private Const DATA_LIMITE As String = "09/12/2026 23:59"
Private Const TERMINO_REAL_PADRAO As String = "09/12/2026 16:30"

Private gLanc As Collection
Private gEspera As Collection
Private gFase As Collection

Private Sub Lanc(uid As Long, id As Long, pct As Long, nome As String)
    gLanc.Add Array(uid, id, pct, nome, "SEM 02")
End Sub

Private Sub Fase(uid As Long, id As Long, pct As Long, nome As String)
    gFase.Add Array(uid, id, pct, nome, "FASE INICIAL")
End Sub

Private Sub Espera(uid As Long, id As Long, pct As Long, nome As String, inicio As String)
    gEspera.Add Array(uid, id, pct, nome, inicio)
End Sub

Private Sub CarregarListas()
    Set gLanc = New Collection
    Set gEspera = New Collection
    Set gFase = New Collection
    Lanc 1841, 5, 100, "Realizar aquisição de juntas e estojos (BV, PL e bocais)"
    Lanc 1844, 8, 100, "Realizar aquisição das tintas"
    Lanc 1845, 9, 100, "Receber as tintas"
    Lanc 1397, 11, 100, "Aquisição de ânodos"
    Lanc 1396, 12, 100, "Chegada de ânodos"
    Lanc 1531, 14, 100, "Aquisição de novas válvulas"
    Lanc 4432, 48, 100, "AGUARDANDO MOBILIZAÇÃO DO CONTRATO"
    Lanc 1353, 57, 100, "Preparação da superfície nas juntas do fundo"
    Lanc 1964, 60, 100, "Abertura dos bocais superiores (teto)"
    Lanc 1259, 61, 100, "Preparação e limpeza de todos os bocais (superiores, laterai"
    Lanc 1965, 64, 85, "Realizar montagem de andaime para inspeção do costado intern"
    Lanc 1407, 65, 70, "Realizar lavagem fina do costado"
    Lanc 1566, 102, 100, "Hidrojateamento do teto externo"
    Lanc 1568, 104, 100, "Confecção das chapas sobrepostas (bacalhau)"
    Lanc 1569, 105, 100, "Instalação das chapas sobrepostas (bacalhau)"
    Lanc 1570, 106, 100, "Remoção das chapas corroídas"
    Lanc 1571, 107, 100, "Confecção das novas chapas"
    Lanc 1572, 108, 100, "Instalação das novas chapas"
    Lanc 1289, 109, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1290, 110, 100, "Aplicação tinta de acabamento - N 2677"
    Lanc 1541, 112, 100, "Remoção de chapa do teto para inspeção BRAVA da coroa centra"
    Lanc 1542, 113, 100, "Inspeção BRAVA"
    Lanc 1543, 114, 100, "Reparo da viga N 14"
    Lanc 1544, 115, 100, "Substituição de parafusos e porcas das vigas"
    Lanc 1545, 116, 100, "Soldagem de chapa do teto após inspeção"
    Lanc 1558, 118, 100, "Fabricação de molduras a substituir dos bocais do teto"
    Lanc 1559, 119, 100, "Substituição de molduras dos bocais do teto"
    Lanc 1560, 120, 100, "Fabricação da tampa de um bocal"
    Lanc 1265, 124, 100, "Abertura da tampa da escotilha de medição"
    Lanc 1301, 125, 100, "Reparo da tampa da escotilha de medição"
    Lanc 1305, 126, 100, "Preparação de Superfície"
    Lanc 1306, 127, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1307, 128, 100, "Aplicação tinta de acabamento - N 2677"
    Lanc 1574, 137, 100, "Preparação de superfície"
    Lanc 1575, 138, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1576, 139, 100, "Aplicação tinta de acabamento - N 2677"
    Lanc 1554, 142, 100, "Confecção de suportes do guarda-corpo do teto a substituir"
    Lanc 1555, 143, 100, "Substituição de suportes do guarda-corpo do teto"
    Lanc 1556, 144, 100, "Instalação de chapas de reforço no costado"
    Lanc 1280, 147, 70, "Preparação de Superfície"
    Lanc 1281, 148, 70, "Aplicação tinta de fundo - N 2630"
    Lanc 1282, 149, 70, "Aplicação tinta de acabamento - N 2677"
    Lanc 1520, 151, 100, "Remoção de trechos danificados"
    Lanc 1521, 152, 100, "Confecção de chapas/cantoneiras a substituir"
    Lanc 1522, 153, 100, "Instalação de novas chapas/cantoneiras"
    Lanc 1533, 155, 100, "Remoção de trechos danificados"
    Lanc 1534, 156, 100, "Confecção de chapas/cantoneiras a substituir"
    Lanc 1535, 157, 100, "Instalação de novas chapas/cantoneiras"
    Lanc 1268, 159, 100, "Preparação de Superfície"
    Lanc 1269, 160, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1270, 161, 100, "Aplicação tinta de acabamento - N 2677"
    Lanc 1297, 163, 90, "Preparação de Superfície"
    Lanc 1298, 164, 90, "Aplicação tinta de fundo - N 2630"
    Lanc 1300, 165, 90, "Aplicação tinta de acabamento - N 2677"
    Lanc 1527, 168, 100, "Remoção de spools"
    Lanc 1272, 173, 100, "Preparação de Superfície"
    Lanc 1409, 174, 85, "Aplicação tinta de acabamento - N 2677"
    Lanc 1905, 176, 100, "Reparar a chapa defletora (remoção, corte, solda e chapa nov"
    Lanc 1293, 177, 100, "Preparação de Superfície"
    Lanc 1294, 178, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1295, 179, 85, "Aplicação tinta de acabamento - N 2677"
    Lanc 1564, 181, 100, "Fabricação da haste de sustentação"
    Lanc 1565, 182, 100, "Instalação da haste de sustentação"
    Lanc 1310, 184, 100, "Realocação de placa de identificação"
    Lanc 1220, 190, 100, "Remoção da câmara de espuma"
    Lanc 1183, 191, 100, "Manutenção da câmara de espuma"
    Lanc 2031, 198, 100, "Preparação de Superfície"
    Lanc 2030, 199, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 2029, 200, 90, "Aplicação tinta de acabamento - N 2677"
    Lanc 1537, 202, 100, "Remoção de trechos danificados"
    Lanc 1538, 203, 100, "Confecção de chapas/cantoneiras a substituir"
    Lanc 1539, 204, 100, "Instalação de novas chapas/cantoneiras"
    Lanc 1383, 206, 100, "Montagem de andaime"
    Lanc 1312, 207, 100, "Remoção de aspersores"
    Lanc 1313, 208, 100, "Limpeza de arspersores"
    Lanc 1314, 209, 100, "Instalação de arspersores"
    Lanc 1524, 211, 100, "Fabricação de novos tubos dos arspersores"
    Lanc 1525, 212, 100, "Instalação de novos tubos dos arspersores"
    Lanc 1276, 214, 100, "Preparação de Superfície"
    Lanc 1277, 215, 100, "Aplicação tinta de fundo - N 2630"
    Lanc 1547, 218, 100, "Remoção dos suportes da linha de LGE (lado norte)"
    Lanc 1548, 219, 100, "Montagem de andaime"
    Lanc 1549, 220, 100, "Remoção dos suportes da linha de LGE (lado sul)"
    Lanc 1550, 221, 100, "Tratamento e pintura dos suportes"
    Lanc 1551, 222, 100, "Montagem dos suportes"
    Lanc 1796, 229, 100, "Preparar a superfície"
    Lanc 1797, 230, 100, "Aplicar a tinta de fundo - N 2630"
    Lanc 1331, 237, 100, "Remoção da válvula"
    Lanc 1334, 238, 100, "Transporte da válvula"
    Lanc 1335, 239, 100, "Manutenção da válvula"
    Lanc 1332, 240, 100, "Confecção de suporte definitivo"
    Lanc 1375, 241, 100, "Remoção de suporte provisório instalado"
    Lanc 1806, 252, 100, "Emitir PT/APR e bloquear (LOTO) a válvula"
    Lanc 1807, 253, 100, "Remover a válvula da saída de óleo"
    Lanc 1808, 254, 100, "Transportar e realizar a manutenção da válvula"
    Espera 1184, 192, 100, "Preparação de Superfície / Jato abrasivo - Interno", "16/12/26"
    Espera 1185, 193, 100, "Aplicação tinta de acabamento - N 2912 - Interno", "04/01/27"
    Espera 1187, 194, 100, "Aplicação tinta de fundo - N 2630 - Externo", "05/01/27"
    Espera 1188, 195, 100, "Aplicação tinta de acabamento - N 2677 - Externo", "06/01/27"
    Espera 1189, 196, 50, "Instalação das câmaras de espumas", "06/01/27"
    Fase 1578, 2, 100, "Início da Pré-Parada"
    Fase 1842, 6, 100, "Receber juntas e estojos"
    Fase 4358, 17, 100, "Realizar montagem de área de vivência e banheiros"
    Fase 4360, 19, 100, "Transportar materiais do CI"
    Fase 4361, 20, 100, "Transportar materiais da CONTRATADA"
    Fase 4363, 22, 100, "Montar infra estrutura eletrica"
    Fase 1581, 23, 100, "Término da Pré-Parada"
    Fase 1583, 25, 100, "Início da Parada"
    Fase 1849, 28, 100, "Liberar o tanque pela operação"
    Fase 1850, 29, 100, "Realizar plano de bloqueio Manual, automático e Elétrico"
    Fase 1851, 30, 100, "Mobilizar equipamentos para drenagem"
    Fase 1852, 31, 100, "Montar equipamentos para drenagem"
    Fase 1853, 32, 100, "Realizar drenagem do tanque e linhas interligadas"
    Fase 1854, 33, 100, "Realizar drenagem da linha de entrada para retirar a válvula"
    Fase 354, 34, 100, "Realizar plano de bloqueios físicos (raquete / flange cego /"
    Fase 1856, 36, 100, "Realizar abertura do equipamento (BV's)"
    Fase 1899, 37, 100, "Instalar Exaustor (Exaustor do CI)"
    Fase 1898, 38, 100, "Realizar Aeração do Tanque (Aeração do CI)"
    Fase 1900, 39, 100, "Realizar Inspeção Visual de Abertura (Liberação para Levar o"
    Fase 1412, 41, 100, "Limpeza - Costado (1º anel)"
    Fase 1498, 42, 100, "Limpeza - Costado (lavagem grossa)"
    Fase 1858, 43, 100, "Realizar lavagem fina do fundo, costado e teto (interno) / C"
    Fase 1860, 44, 100, "Realizar inspeção visual de liberação de acesso"
End Sub

Public Sub AtualizarTQ122236_SEM02()
    Dim pj As Project, t As Task, it As Variant, lista As Collection
    Dim dLim As Date, dFim As Date
    Dim resp As VbMsgBoxResult, aplicar As Boolean, comFase As Boolean
    Dim linhas As New Collection
    Dim nOk As Long, nFase As Long, nPula As Long, nAviso As Long
    Dim acao As String, pctAntes As Long, obs As String, terTxt As String
    Dim dIni As Date, dTer As Date, k As Integer

    Set pj = ActiveProject
    If pj Is Nothing Then MsgBox "Abra o cronograma do TQ-1222.36.", vbExclamation: Exit Sub
    If InStr(1, pj.Name, "1222", vbTextCompare) = 0 Or InStr(1, pj.Name, "36", vbTextCompare) = 0 Then
        If MsgBox("O projeto ativo e '" & pj.Name & "'. Esta macro e do TQ-1222.36. Continuar mesmo assim?", _
                  vbYesNo + vbExclamation) = vbNo Then Exit Sub
    End If
    dLim = CDate(DATA_LIMITE): dFim = CDate(TERMINO_REAL_PADRAO)
    CarregarListas

    resp = MsgBox("Concluir tambem a FASE INICIAL?" & vbCrLf & vbCrLf & _
                  gFase.Count & " atividades da pre-parada e da liberacao operacional estao em 0% no MPP " & _
                  "(out-dez/2025), mas a contratada ja lancou servicos posteriores." & vbCrLf & vbCrLf & _
                  "SIM = concluir com as datas programadas" & vbCrLf & "NAO = deixar como esta", _
                  vbYesNoCancel + vbQuestion, "Atualizar TQ-1222.36")
    If resp = vbCancel Then Exit Sub
    comFase = (resp = vbYes)

    resp = MsgBox("TQ-1222.36 - avanco da SEM 02" & vbCrLf & _
                  "Lancamentos da contratada: " & gLanc.Count & vbCrLf & _
                  "Fase inicial: " & IIf(comFase, gFase.Count & " atividades", "nao") & vbCrLf & _
                  "Aguardando data real (nao lancadas): " & gEspera.Count & vbCrLf & _
                  "Avanco ate: " & Format$(dLim, "dd/mm/yyyy hh:nn") & vbCrLf & vbCrLf & _
                  "SIM = SIMULAR (so gera o log)" & vbCrLf & "NAO = APLICAR" & vbCrLf & "CANCELAR = sair", _
                  vbYesNoCancel + vbQuestion, "Atualizar TQ-1222.36")
    If resp = vbCancel Then Exit Sub
    aplicar = (resp = vbNo)

    linhas.Add "Modo;" & IIf(aplicar, "APLICAR", "SIMULAR") & ";Projeto;" & pj.Name & ";Avanco ate;" & Format$(dLim, "dd/mm/yyyy hh:nn") & ";Fase inicial;" & IIf(comFase, "SIM", "NAO")
    linhas.Add "Origem;ID exclusivo;ID;Atividade;% antes;% lancado;Inicio;Termino agendado;Acao;Termino real / concluido ate;Observacao"

    If aplicar Then Application.OpenUndoTransaction "Avanco SEM 02 TQ-1222.36"
    On Error GoTo Falha
    For k = 1 To 2
        If k = 1 Then
            If Not comFase Then GoTo ProximaLista
            Set lista = gFase
        Else
            Set lista = gLanc
        End If
        For Each it In lista
            Set t = Nothing
            On Error Resume Next
            Set t = pj.Tasks.UniqueID(CLng(it(0)))
            On Error GoTo Falha
            obs = "": acao = "": terTxt = ""
            If t Is Nothing Then
                linhas.Add it(4) & ";" & it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";;;PULADA;;ID exclusivo nao encontrado"
                nPula = nPula + 1: GoTo Proximo
            End If
            If Left$(t.Name, Len(it(3))) <> it(3) Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & t.PercentComplete & ";" & it(2) & ";;;PULADA;;Nome diferente do esperado: " & it(3)
                nPula = nPula + 1: GoTo Proximo
            End If
            If t.Summary Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";;" & it(2) & ";;;PULADA;;E resumo"
                nPula = nPula + 1: GoTo Proximo
            End If
            If t.ID <> it(1) Then obs = "ID mudou (era " & it(1) & "). "
            pctAntes = t.PercentComplete
            dIni = t.Start: dTer = t.Finish
            If CLng(it(2)) <= pctAntes Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";PULADA;;" & obs & "Cronograma ja tem avanco igual ou maior"
                nPula = nPula + 1: GoTo Proximo
            End If
            If dIni > dLim Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";PULADA;;" & obs & "Inicio depois do limite - informar data real"
                nPula = nPula + 1: GoTo Proximo
            End If
            If CLng(it(2)) >= 100 Then
                If dTer <= dLim Then
                    acao = "100% (termino real = termino agendado)": terTxt = Fd(dTer)
                    If aplicar Then t.PercentComplete = 100
                Else
                    acao = "100% com termino real " & Format$(dFim, "dd/mm hh:nn"): terTxt = Fd(dFim)
                    If aplicar Then t.ActualFinish = dFim
                End If
            Else
                acao = "% parcial"
                If aplicar Then
                    t.PercentComplete = CLng(it(2))
                    If IsDate(t.Stop) Then
                        terTxt = Fd(t.Stop)
                        If CDate(t.Stop) > dLim Then obs = obs & "ATENCAO: parte concluida vai ate " & Fd(t.Stop) & " (depois do limite). ": nAviso = nAviso + 1
                    End If
                Else
                    terTxt = "calculado ao aplicar"
                End If
            End If
            If k = 1 Then nFase = nFase + 1 Else nOk = nOk + 1
            linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";" & acao & ";" & terTxt & ";" & obs
Proximo:
        Next it
ProximaLista:
    Next k
    On Error GoTo 0
    If aplicar Then Application.CloseUndoTransaction: Application.CalculateProject

    For Each it In gEspera
        linhas.Add "SEM 02;" & it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";" & it(4) & ";;AGUARDANDO DATA REAL;;Contratada lancou " & it(2) & "% mas o inicio programado e " & it(4)
    Next it

    Dim arq As String: arq = GravarLog(pj, linhas, aplicar)
    MsgBox IIf(aplicar, "APLICADO", "SIMULACAO") & " - TQ-1222.36" & vbCrLf & vbCrLf & _
           "Lancamentos da contratada: " & nOk & vbCrLf & _
           "Fase inicial concluida: " & nFase & vbCrLf & _
           "Puladas: " & nPula & vbCrLf & _
           "Avisos (parte concluida depois do limite): " & nAviso & vbCrLf & _
           "Aguardando data real: " & gEspera.Count & vbCrLf & vbCrLf & "Log: " & arq & _
           IIf(aplicar, vbCrLf & vbCrLf & "Confira e salve como nova revisao. Ctrl+Z desfaz tudo.", ""), _
           IIf(nPula + nAviso > 0, vbExclamation, vbInformation), "Atualizar TQ-1222.36"
    Exit Sub
Falha:
    Dim msg As String: msg = "Erro " & Err.Number & ": " & Err.Description
    On Error Resume Next
    If Not t Is Nothing Then msg = msg & vbCrLf & "Tarefa " & t.ID & " - " & t.Name
    If aplicar Then Application.CloseUndoTransaction
    MsgBox msg & IIf(aplicar, vbCrLf & vbCrLf & "Use Ctrl+Z para desfazer o que ja foi aplicado.", ""), vbCritical
End Sub

Private Function Fd(v As Variant) As String
    If IsDate(v) Then Fd = Format$(CDate(v), "dd/mm/yyyy hh:nn") Else Fd = "ND"
End Function

Private Function Limpa(s As String) As String
    Limpa = Replace(s, ";", ",")
End Function

Private Function GravarLog(pj As Project, linhas As Collection, aplicar As Boolean) As String
    Dim pasta As String, arq As String, f As Integer, i As Long
    pasta = pj.Path
    If Len(pasta) = 0 Then pasta = Environ$("TEMP")
    arq = pasta & "\LOG_TQ-1222.36_SEM02_" & IIf(aplicar, "APLICADO_", "SIMULACAO_") & Format$(Now, "yyyymmdd_hhnnss") & ".csv"
    f = FreeFile
    Open arq For Output As #f
    For i = 1 To linhas.Count: Print #f, linhas(i): Next i
    Close #f
    GravarLog = arq
End Function
